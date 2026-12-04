import { type Activity } from "@/types"

/**
 * Persistencia simple en localStorage. Todo va envuelto en try/catch porque
 * el almacenamiento puede no estar disponible (modo privado, cuota llena,
 * datos corruptos): en ese caso la app sigue funcionando sin guardar nada.
 */

export type StoredAccount = {
  active: boolean
  name: string
  email: string
  phone: string
  createdAt?: string
}

const ACCOUNT_KEY = "nexar:cuenta"
const SAVED_KEY = "nexar:guardadas"
const INTERESTS_KEY = "nexar:intereses"

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Sin almacenamiento disponible: se ignora.
  }
}

function removeKey(key: string) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Sin almacenamiento disponible: se ignora.
  }
}

function isString(value: unknown): value is string {
  return typeof value === "string"
}

export function loadAccount(): StoredAccount | null {
  const data = readJson(ACCOUNT_KEY)
  if (!data || typeof data !== "object") return null
  const record = data as Record<string, unknown>
  if (record.active !== true || !isString(record.name)) return null
  return {
    active: true,
    name: record.name,
    email: isString(record.email) ? record.email : "",
    phone: isString(record.phone) ? record.phone : "",
    createdAt: isString(record.createdAt) ? record.createdAt : undefined,
  }
}

export function saveAccount(account: StoredAccount | null) {
  if (!account || !account.active) {
    removeKey(ACCOUNT_KEY)
    return
  }
  writeJson(ACCOUNT_KEY, account)
}

const activityKeys: (keyof Activity)[] = [
  "id",
  "category",
  "name",
  "place",
  "schedule",
  "cost",
  "institution",
  "image",
]

function isActivity(value: unknown): value is Activity {
  if (!value || typeof value !== "object") return false
  const record = value as Record<string, unknown>
  return activityKeys.every((key) => isString(record[key]))
}

export function loadSaved(): Activity[] {
  const data = readJson(SAVED_KEY)
  if (!Array.isArray(data)) return []
  const seen = new Set<string>()
  return data.filter((item): item is Activity => {
    if (!isActivity(item) || seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

export function saveSaved(saved: Activity[]) {
  writeJson(SAVED_KEY, saved)
}

export function loadInterests(): string[] {
  const data = readJson(INTERESTS_KEY)
  return Array.isArray(data) ? data.filter(isString) : []
}

export function saveInterests(interests: string[]) {
  writeJson(INTERESTS_KEY, interests)
}
