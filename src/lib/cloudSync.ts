/**
 * Datos compartidos entre dispositivos (Firebase / Firestore).
 *
 * El sitio sigue guardando todo en localStorage, como siempre. Esta capa
 * copia a la nube las claves compartidas (cuentas, instituciones,
 * inscripciones, actividades, chats, amistades, asistencias) y trae los
 * cambios de los demás dispositivos en vivo. Cuando llega algo nuevo se
 * escribe en localStorage y se avisa con un evento "storage", el mismo que
 * ya escuchan las pantallas, así se actualizan solas.
 *
 * Cómo se guarda en Firestore: una colección por clave ("sync_nexar_chats",
 * etc.) con un documento por elemento (una inscripción, una institución, el
 * chat de una actividad…). Así dos personas escriben a la vez sin pisarse y
 * ningún documento pasa el límite de 1 MB. Las fotos grandes (data:…) van
 * aparte, partidas, en "sync_media".
 *
 * Lo que es de cada navegador (sesión activa, guardadas, intereses, sesión
 * del admin, videos en IndexedDB) NO se comparte.
 */
import { initializeApp } from "firebase/app"
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  runTransaction,
  setDoc,
  type Firestore,
} from "firebase/firestore"
import { firebaseConfig } from "@/firebaseConfig"
import { itemIdentity, merge3 } from "@/lib/syncMerge"

/** Claves de localStorage que se comparten y su forma. */
export const SHARED_KEYS = {
  "nexar:usuarios": "list",
  "nexar:instituciones": "list",
  "nexar:inscripciones": "list",
  "nexar:actividades-institucion": "list",
  "nexar:recuperacion": "list",
  "nexar:asistencias": "list",
  "nexar:amigos": "object",
  "nexar:chats": "object",
} as const

type SharedKey = keyof typeof SHARED_KEYS
type Entries = Map<string, unknown>
type Status = "conectando" | "conectado" | "sin-conexion"

const BASE_PREFIX = "nexar:sync-base:"
const MEDIA_PREFIX = "nexar-media:"
const MEDIA_MIN = 40_000
const MEDIA_PART = 800_000

const isShared = (key: string | null): key is SharedKey =>
  Boolean(key && key in SHARED_KEYS)

let db: Firestore | null = null
let started = false
let applyingRemote = false
let status: Status = "conectando"
const statusListeners = new Set<(value: Status) => void>()
const pending = new Map<SharedKey, ReturnType<typeof setTimeout>>()
const mediaCache = new Map<string, string>()
const firstSnapshot = new Map<SharedKey, boolean>()

const nativeSetItem = Storage.prototype.setItem
const nativeRemoveItem = Storage.prototype.removeItem

// --- utilidades -----------------------------------------------------------

function hashText(text: string) {
  let a = 0x811c9dc5
  let b = 0x01000193
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index)
    a = Math.imul(a ^ code, 16777619) >>> 0
    b = Math.imul(b + code, 2246822519) >>> 0
  }
  return a.toString(36) + b.toString(36) + text.length.toString(36)
}

const collectionName = (key: SharedKey) => `sync_${key.replace(/[^a-z0-9]+/gi, "_")}`

function readJson(raw: string | null): unknown {
  if (raw == null) return undefined
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}

const readLocal = (key: SharedKey) => readJson(localStorage.getItem(key))

/** Valor de localStorage → mapa id → elemento. */
function toEntries(key: SharedKey, value: unknown): Entries {
  const entries: Entries = new Map()
  if (SHARED_KEYS[key] === "list") {
    if (Array.isArray(value)) for (const item of value) entries.set(itemIdentity(item), item)
  } else if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [name, item] of Object.entries(value)) entries.set(`k:${name}`, item)
  }
  return entries
}

/** Mapa id → elemento → valor para localStorage (las listas, en orden). */
function fromEntries(key: SharedKey, entries: Entries, order?: Map<string, number>) {
  if (SHARED_KEYS[key] === "list") {
    const ids = [...entries.keys()]
    if (order) ids.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
    return ids.map((id) => entries.get(id))
  }
  const result: Record<string, unknown> = {}
  for (const [id, item] of entries) result[id.slice(2)] = item
  return result
}

function loadBase(key: SharedKey): Entries {
  const raw = readJson(localStorage.getItem(BASE_PREFIX + key))
  return new Map(Array.isArray(raw) ? (raw as [string, unknown][]) : [])
}

function saveBase(key: SharedKey, entries: Entries) {
  nativeSetItem.call(localStorage, BASE_PREFIX + key, JSON.stringify([...entries]))
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

function setStatus(next: Status) {
  if (status === next) return
  status = next
  for (const listener of statusListeners) listener(next)
}

export function syncStatus() {
  return status
}

export function onSyncStatus(listener: (value: Status) => void) {
  statusListeners.add(listener)
  return () => {
    statusListeners.delete(listener)
  }
}

// --- fotos grandes ---------------------------------------------------------

/** Cambia cada data:… grande por una referencia y la sube aparte. */
async function extractMedia(value: unknown): Promise<unknown> {
  if (typeof value === "string") {
    if (!value.startsWith("data:") || value.length < MEDIA_MIN) return value
    const id = hashText(value)
    if (!mediaCache.has(id)) {
      const parts = Math.ceil(value.length / MEDIA_PART)
      for (let index = 0; index < parts; index += 1) {
        await setDoc(doc(db!, "sync_media", `${id}_${index}`), {
          data: value.slice(index * MEDIA_PART, (index + 1) * MEDIA_PART),
        })
      }
      await setDoc(doc(db!, "sync_media", id), { parts })
      mediaCache.set(id, value)
    }
    return MEDIA_PREFIX + id
  }
  if (Array.isArray(value)) return Promise.all(value.map(extractMedia))
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {}
    for (const [name, item] of Object.entries(value)) result[name] = await extractMedia(item)
    return result
  }
  return value
}

async function loadMedia(id: string) {
  const cached = mediaCache.get(id)
  if (cached) return cached
  const head = await getDoc(doc(db!, "sync_media", id))
  const parts = Number(head.data()?.parts ?? 0)
  let text = ""
  for (let index = 0; index < parts; index += 1) {
    const part = await getDoc(doc(db!, "sync_media", `${id}_${index}`))
    text += String(part.data()?.data ?? "")
  }
  if (text) mediaCache.set(id, text)
  return text
}

/** Vuelve a poner las fotos donde había referencias. */
async function resolveMedia(value: unknown): Promise<unknown> {
  if (typeof value === "string") {
    if (!value.startsWith(MEDIA_PREFIX)) return value
    return (await loadMedia(value.slice(MEDIA_PREFIX.length))) || ""
  }
  if (Array.isArray(value)) return Promise.all(value.map(resolveMedia))
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {}
    for (const [name, item] of Object.entries(value)) result[name] = await resolveMedia(item)
    return result
  }
  return value
}

// --- subir cambios de este dispositivo ------------------------------------

function schedulePush(key: SharedKey) {
  if (!db) return
  clearTimeout(pending.get(key))
  pending.set(
    key,
    setTimeout(() => {
      pending.delete(key)
      void push(key)
    }, 400),
  )
}

async function push(key: SharedKey) {
  if (!db || !firstSnapshot.get(key)) return
  const base = loadBase(key)
  const local = toEntries(key, readLocal(key))
  const column = collectionName(key)
  try {
    for (const [id, item] of local) {
      const before = base.get(id)
      if (before !== undefined && same(before, item)) continue
      const ref = doc(db, column, hashText(id))
      const stored = await extractMedia(item)
      await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(ref)
        const remote = snapshot.exists()
          ? readJson(String(snapshot.data().json ?? ""))
          : undefined
        const storedBefore = before === undefined ? undefined : await extractMedia(before)
        const merged = merge3(storedBefore, stored, remote)
        transaction.set(ref, {
          id,
          json: JSON.stringify(merged),
          order: snapshot.exists() ? snapshot.data().order ?? Date.now() : Date.now(),
          updatedAt: Date.now(),
        })
      })
      base.set(id, item)
    }
    for (const id of [...base.keys()]) {
      if (local.has(id)) continue
      await deleteDoc(doc(db, column, hashText(id)))
      base.delete(id)
    }
    saveBase(key, base)
    setStatus("conectado")
  } catch (error) {
    console.warn("[NEXAR] No se pudo subir a la nube:", key, error)
    setStatus("sin-conexion")
    // Se reintenta más tarde.
    setTimeout(() => schedulePush(key), 8000)
  }
}

// --- recibir cambios de los demás -----------------------------------------

function announce(key: SharedKey, oldValue: string | null, newValue: string | null) {
  try {
    window.dispatchEvent(
      new StorageEvent("storage", { key, oldValue, newValue, storageArea: localStorage }),
    )
  } catch {
    window.dispatchEvent(new Event("storage"))
  }
  for (const listener of changeListeners) listener(key)
}

const changeListeners = new Set<(key: SharedKey) => void>()

/** Aviso cuando llegan datos de otro dispositivo (p. ej. para rearmar el catálogo). */
export function onCloudChange(listener: (key: SharedKey) => void) {
  changeListeners.add(listener)
  return () => {
    changeListeners.delete(listener)
  }
}

function listen(key: SharedKey) {
  onSnapshot(
    collection(db!, collectionName(key)),
    async (snapshot) => {
      if (snapshot.metadata.hasPendingWrites) return
      const remote: Entries = new Map()
      const order = new Map<string, number>()
      for (const item of snapshot.docs) {
        const data = item.data()
        const id = String(data.id ?? "")
        const value = readJson(String(data.json ?? ""))
        if (!id || value === undefined) continue
        remote.set(id, await resolveMedia(value))
        order.set(id, Number(data.order ?? 0))
      }
      const isFirst = !firstSnapshot.get(key)
      const base = isFirst && !localStorage.getItem(BASE_PREFIX + key) ? undefined : loadBase(key)
      const localValue = readLocal(key)
      const local = toEntries(key, localValue)

      // Mezcla: lo de la nube + lo que este dispositivo cambió y no subió.
      const merged: Entries = new Map(remote)
      const baseEntries = base ?? new Map()
      for (const id of baseEntries.keys()) {
        if (!local.has(id) && same(baseEntries.get(id), remote.get(id))) merged.delete(id)
      }
      for (const [id, item] of local) {
        const before = baseEntries.get(id)
        if (before !== undefined && same(before, item)) continue
        merged.set(id, remote.has(id) ? merge3(before, item, remote.get(id)) : item)
        if (!order.has(id)) order.set(id, Date.now() + order.size)
      }

      saveBase(key, remote)
      firstSnapshot.set(key, true)
      setStatus("conectado")

      const nextValue = fromEntries(key, merged, order)
      const oldRaw = localStorage.getItem(key)
      const byId = (a: [string, unknown], b: [string, unknown]) => a[0].localeCompare(b[0])
      const sameContent = localValue !== undefined && same([...local].sort(byId), [...merged].sort(byId))
      if (!sameContent) {
        const nextRaw = JSON.stringify(nextValue)
        applyingRemote = true
        try {
          nativeSetItem.call(localStorage, key, nextRaw)
        } finally {
          applyingRemote = false
        }
        announce(key, oldRaw, nextRaw)
      }
      // Lo que quedó solo en este dispositivo se sube.
      if (merged.size !== remote.size || [...merged].some(([id, item]) => !same(item, remote.get(id)))) {
        schedulePush(key)
      }
    },
    (error) => {
      console.warn("[NEXAR] Sin conexión con la nube:", key, error)
      setStatus("sin-conexion")
    },
  )
}

// --- arranque ---------------------------------------------------------------

/** Conecta con Firebase. Si algo falla, el sitio sigue andando solo con este navegador. */
export function startCloudSync() {
  if (started || typeof window === "undefined") return
  started = true
  try {
    db = getFirestore(initializeApp(firebaseConfig))
  } catch (error) {
    console.warn("[NEXAR] No se pudo iniciar Firebase:", error)
    setStatus("sin-conexion")
    return
  }

  // Cada vez que el sitio guarda una clave compartida, se sube.
  Storage.prototype.setItem = function setItem(name: string, value: string) {
    nativeSetItem.call(this, name, value)
    if (this === localStorage && !applyingRemote && isShared(name)) schedulePush(name)
  }
  Storage.prototype.removeItem = function removeItem(name: string) {
    nativeRemoveItem.call(this, name)
    if (this === localStorage && !applyingRemote && isShared(name)) schedulePush(name)
  }

  for (const key of Object.keys(SHARED_KEYS) as SharedKey[]) listen(key)
}
