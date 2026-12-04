import { type Activity } from "@/types"

/**
 * Persistencia simple en localStorage. Todo va envuelto en try/catch porque
 * el almacenamiento puede no estar disponible (modo privado, cuota llena,
 * datos corruptos): en ese caso la app sigue funcionando sin guardar nada.
 */

/** Tipo de cuenta. Las cuentas guardadas antes de existir los perfiles son "senior". */
export type AccountType = "senior" | "moderator" | "institution"

export const accountTypeLabels: Record<AccountType, string> = {
  senior: "Persona mayor",
  moderator: "Moderador",
  institution: "Institución",
}

/**
 * Cuenta guardada en este dispositivo.
 * - `name` es siempre la persona que usa la cuenta: la persona mayor, el
 *   moderador o la persona responsable de la institución.
 * - Los campos opcionales dependen del tipo de cuenta.
 */
export type StoredAccount = {
  active: boolean
  type: AccountType
  name: string
  email: string
  phone: string
  createdAt?: string
  // Moderador
  relationship?: string
  seniorName?: string
  preferredCategories?: string[]
  preferredDays?: string[]
  preferredTimes?: string[]
  // Institución
  institutionName?: string
  /** Usuario de ingreso, p. ej. "fundacionastur@nexar.com". */
  nexarUser?: string
}

/**
 * Institución registrada en este dispositivo (lista de cuentas para "Ingresar").
 * Prototipo: la contraseña se guarda en texto plano en localStorage; en la
 * versión final la valida el servidor.
 */
export type RegisteredInstitution = {
  nexarUser: string
  password: string
  institutionName: string
  responsibleName: string
  email: string
  phone: string
  createdAt: string
}

const ACCOUNT_KEY = "nexar:cuenta"
const SAVED_KEY = "nexar:guardadas"
const INTERESTS_KEY = "nexar:intereses"
const INSTITUTIONS_KEY = "nexar:instituciones"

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

function isAccountType(value: unknown): value is AccountType {
  return value === "senior" || value === "moderator" || value === "institution"
}

function stringList(value: unknown): string[] | undefined {
  return Array.isArray(value) ? value.filter(isString) : undefined
}

function optionalString(value: unknown): string | undefined {
  return isString(value) && value.trim() ? value : undefined
}

export function loadAccount(): StoredAccount | null {
  const data = readJson(ACCOUNT_KEY)
  if (!data || typeof data !== "object") return null
  const record = data as Record<string, unknown>
  if (record.active !== true || !isString(record.name)) return null
  const type: AccountType = isAccountType(record.type) ? record.type : "senior"
  const account: StoredAccount = {
    active: true,
    type,
    name: record.name,
    email: isString(record.email) ? record.email : "",
    phone: isString(record.phone) ? record.phone : "",
    createdAt: isString(record.createdAt) ? record.createdAt : undefined,
  }
  if (type === "moderator") {
    account.relationship = optionalString(record.relationship)
    account.seniorName = optionalString(record.seniorName)
    account.preferredCategories = stringList(record.preferredCategories) ?? []
    account.preferredDays = stringList(record.preferredDays) ?? []
    account.preferredTimes = stringList(record.preferredTimes) ?? []
  }
  if (type === "institution") {
    account.institutionName = optionalString(record.institutionName) ?? record.name
    account.nexarUser = optionalString(record.nexarUser)
  }
  return account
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

/* ---------------- Instituciones registradas ---------------- */

function isInstitution(value: unknown): value is RegisteredInstitution {
  if (!value || typeof value !== "object") return false
  const record = value as Record<string, unknown>
  return (
    [
      "nexarUser",
      "password",
      "institutionName",
      "responsibleName",
      "email",
      "phone",
      "createdAt",
    ] as const
  ).every((key) => isString(record[key]))
}

export function loadInstitutions(): RegisteredInstitution[] {
  const data = readJson(INSTITUTIONS_KEY)
  return Array.isArray(data) ? data.filter(isInstitution) : []
}

function saveInstitutions(list: RegisteredInstitution[]) {
  writeJson(INSTITUTIONS_KEY, list)
}

/** "Fundación Astur" → "fundacionastur" (sin tildes, espacios ni símbolos). */
export function institutionSlug(name: string) {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
  return slug || "institucion"
}

/** Usuario NEXAR libre: si ya existe se le agrega un número (…2@nexar.com). */
export function nextInstitutionUser(name: string) {
  const taken = new Set(loadInstitutions().map((item) => item.nexarUser))
  const base = institutionSlug(name)
  let user = `${base}@nexar.com`
  for (let n = 2; taken.has(user); n += 1) user = `${base}${n}@nexar.com`
  return user
}

/** 8 caracteres fáciles de leer: sin 0, O, o, l, 1 ni I. */
const passwordAlphabet = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"

export function generateTemporaryPassword(length = 8) {
  const values = new Uint32Array(length)
  try {
    window.crypto.getRandomValues(values)
  } catch {
    for (let i = 0; i < length; i += 1) values[i] = Math.floor(Math.random() * 2 ** 32)
  }
  return Array.from(values, (value) => passwordAlphabet[value % passwordAlphabet.length]).join("")
}

/** Normaliza lo que escribe la persona: minúsculas y @nexar.com si falta. */
export function normalizeNexarUser(value: string) {
  const user = value.trim().toLowerCase().replace(/\s+/g, "")
  if (!user) return ""
  return user.includes("@") ? user : `${user}@nexar.com`
}

export function registerInstitution(
  data: Omit<RegisteredInstitution, "nexarUser" | "password" | "createdAt">,
): RegisteredInstitution {
  const institution: RegisteredInstitution = {
    ...data,
    nexarUser: nextInstitutionUser(data.institutionName),
    password: generateTemporaryPassword(),
    createdAt: new Date().toISOString(),
  }
  saveInstitutions([...loadInstitutions(), institution])
  return institution
}

export function findInstitution(user: string, password: string) {
  const nexarUser = normalizeNexarUser(user)
  return (
    loadInstitutions().find(
      (item) => item.nexarUser === nexarUser && item.password === password,
    ) ?? null
  )
}

/** Cambia la contraseña. Devuelve false si la actual no coincide. */
export function changeInstitutionPassword(
  nexarUser: string,
  currentPassword: string,
  nextPassword: string,
) {
  const list = loadInstitutions()
  const index = list.findIndex(
    (item) => item.nexarUser === nexarUser && item.password === currentPassword,
  )
  if (index < 0) return false
  list[index] = { ...list[index], password: nextPassword }
  saveInstitutions(list)
  return true
}
