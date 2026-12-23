import { useEffect, useState } from "react"
import { syncInstitutionCatalog } from "@/lib/catalogSync"
import {
  activityStatus,
  findInstitutionActivity,
  institutionDisplayName,
  loadInstitutionActivities,
  saveInstitutionActivity,
  type InstitutionActivity,
  type VerificationStatus,
} from "@/lib/institutionActivities"

// Verificación de Astur (prototipo).
// - Videos del lugar: en IndexedDB, porque no entran en localStorage.
// - Sesión del admin: en sessionStorage (se cierra al cerrar la pestaña).
// - Aprobar / no aprobar: cambia el status de la actividad en localStorage.
// Más adelante todo esto se migra a Firebase (Storage + Firestore + Auth).

// ---------------------------------------------------------------------------
// IndexedDB: videos (y cualquier archivo pesado) por id
// ---------------------------------------------------------------------------

const DB_NAME = "nexar-media"
const STORE = "media"

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Sin IndexedDB"))
      return
    }
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error("IndexedDB"))
  })
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest,
): Promise<T> {
  const db = await openDb()
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode)
    const request = run(transaction.objectStore(STORE))
    transaction.oncomplete = () => {
      db.close()
      resolve(request.result as T)
    }
    transaction.onerror = () => {
      db.close()
      reject(transaction.error ?? new Error("IndexedDB"))
    }
  })
}

export function createMediaId() {
  return `media-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

/** Guarda un archivo (video del lugar). */
export function putMedia(id: string, blob: Blob) {
  return withStore<IDBValidKey>("readwrite", (store) => store.put(blob, id))
}

/** Lee un archivo guardado, o undefined si no está en este navegador. */
export async function getMedia(id: string): Promise<Blob | undefined> {
  try {
    const result = await withStore<unknown>("readonly", (store) => store.get(id))
    return result instanceof Blob ? result : undefined
  } catch {
    return undefined
  }
}

export async function deleteMedia(id: string) {
  try {
    await withStore("readwrite", (store) => store.delete(id))
  } catch {
    // Sin IndexedDB: no hay nada que borrar.
  }
}

/** URL temporal para mostrar un archivo guardado (null mientras carga o si no está). */
export function useMediaUrl(id: string | null | undefined) {
  const [state, setState] = useState<{ url: string | null; missing: boolean }>({
    url: null,
    missing: false,
  })
  useEffect(() => {
    if (!id) {
      setState({ url: null, missing: false })
      return
    }
    let url: string | null = null
    let cancelled = false
    void getMedia(id).then((blob) => {
      if (cancelled) return
      if (!blob) {
        setState({ url: null, missing: true })
        return
      }
      url = URL.createObjectURL(blob)
      setState({ url, missing: false })
    })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [id])
  return state
}

// ---------------------------------------------------------------------------
// Sesión del admin de Astur (demo)
// ---------------------------------------------------------------------------

export const ADMIN_DEMO_USER = "admin@astur.org.uy"
export const ADMIN_DEMO_PASSWORD = "astur2026"
const ADMIN_SESSION_KEY = "nexar:admin-sesion"

export function checkAdminLogin(user: string, password: string) {
  // Tolerante con espacios y con la mayúscula automática del celular.
  return (
    user.trim().toLowerCase() === ADMIN_DEMO_USER &&
    password.trim().toLowerCase() === ADMIN_DEMO_PASSWORD
  )
}

export function isAdminLoggedIn() {
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === ADMIN_DEMO_USER
  } catch {
    return false
  }
}

export function setAdminSession(active: boolean) {
  try {
    if (active) window.sessionStorage.setItem(ADMIN_SESSION_KEY, ADMIN_DEMO_USER)
    else window.sessionStorage.removeItem(ADMIN_SESSION_KEY)
  } catch {
    // Sin almacenamiento: la sesión dura lo que dure la página.
  }
}

// ---------------------------------------------------------------------------
// Revisión
// ---------------------------------------------------------------------------

export const rejectionReasons = [
  "Faltan datos",
  "La foto no corresponde",
  "El lugar no es accesible",
  "Otro",
] as const

export function activitiesByStatus(): Record<VerificationStatus, InstitutionActivity[]> {
  const result: Record<VerificationStatus, InstitutionActivity[]> = {
    pending: [],
    approved: [],
    rejected: [],
  }
  loadInstitutionActivities().forEach((activity) => {
    result[activityStatus(activity)].push(activity)
  })
  // Pendientes: la que espera hace más tiempo, primero.
  const sentAt = (activity: InstitutionActivity) => activity.submittedAt ?? activity.updatedAt
  result.pending.sort((a, b) => sentAt(a).localeCompare(sentAt(b)))
  const reviewed = (activity: InstitutionActivity) => activity.reviewedAt ?? activity.updatedAt
  result.approved.sort((a, b) => reviewed(b).localeCompare(reviewed(a)))
  result.rejected.sort((a, b) => reviewed(b).localeCompare(reviewed(a)))
  return result
}

function review(id: string, status: Exclude<VerificationStatus, "pending">, note?: string) {
  const activity = findInstitutionActivity(id)
  if (!activity) return false
  const saved = saveInstitutionActivity({
    ...activity,
    status,
    reviewNote: status === "rejected" ? note?.trim() || "Sin motivo" : undefined,
    reviewedAt: new Date().toISOString(),
  })
  // Suma (o saca) la actividad del sitio público.
  syncInstitutionCatalog()
  return saved
}

export function approveActivity(id: string) {
  return review(id, "approved")
}

export function rejectActivity(id: string, note: string) {
  return review(id, "rejected", note)
}

// ---------------------------------------------------------------------------
// Datos de contacto de la institución (registradas en este dispositivo)
// ---------------------------------------------------------------------------

export type InstitutionContact = {
  institutionName: string
  responsibleName?: string
  email?: string
  phone?: string
  nexarUser?: string
}

function normalize(name: string) {
  return institutionDisplayName(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
}

/** Lee "nexar:instituciones" directamente (sin la contraseña). */
export function findInstitutionContact(institutionName: string): InstitutionContact | undefined {
  try {
    const raw = window.localStorage.getItem("nexar:instituciones")
    const list: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(list)) return undefined
    const target = normalize(institutionName)
    for (const item of list) {
      if (!item || typeof item !== "object") continue
      const record = item as Record<string, unknown>
      const name = typeof record.institutionName === "string" ? record.institutionName : ""
      if (!name || normalize(name) !== target) continue
      const text = (key: string) =>
        typeof record[key] === "string" && (record[key] as string).trim()
          ? (record[key] as string).trim()
          : undefined
      return {
        institutionName: name,
        responsibleName: text("responsibleName"),
        email: text("email"),
        phone: text("phone"),
        nexarUser: text("nexarUser"),
      }
    }
  } catch {
    // Datos rotos: se muestran como "sin datos".
  }
  return undefined
}
