import { type Activity, type SeniorProfile } from "@/types"

export type { SeniorProfile }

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
  /** Personas que acompaña (al menos una). */
  seniors?: SeniorProfile[]
  /** Persona activa: a quién anota y para quién recomienda. */
  activeSeniorId?: string
  /**
   * Formato anterior (una sola persona). Solo se leen para migrar a
   * `seniors`; las cuentas nuevas no los guardan.
   */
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
    let seniors = Array.isArray(record.seniors)
      ? record.seniors
          .map(parseSenior)
          .filter((item): item is SeniorProfile => item !== null)
      : []
    if (seniors.length === 0) {
      // Cuenta del formato anterior: una sola persona con campos sueltos.
      seniors = [
        {
          id: newSeniorId(),
          name: optionalString(record.seniorName) ?? "La persona que acompañás",
          contact: "moderator",
          preferredCategories: stringList(record.preferredCategories) ?? [],
          preferredDays: stringList(record.preferredDays) ?? [],
          preferredTimes: stringList(record.preferredTimes) ?? [],
        },
      ]
    }
    account.seniors = seniors
    account.activeSeniorId = seniors.some((item) => item.id === record.activeSeniorId)
      ? (record.activeSeniorId as string)
      : seniors[0].id
  }
  if (type === "institution") {
    account.institutionName = optionalString(record.institutionName) ?? record.name
    account.nexarUser = optionalString(record.nexarUser)
  }
  return account
}

function parseSenior(value: unknown): SeniorProfile | null {
  if (!value || typeof value !== "object") return null
  const record = value as Record<string, unknown>
  if (!isString(record.id) || !isString(record.name) || !record.name.trim()) {
    return null
  }
  const contact = record.contact === "direct" ? "direct" : "moderator"
  return {
    id: record.id,
    name: record.name,
    neighborhood: optionalString(record.neighborhood),
    contact,
    phone: contact === "direct" ? optionalString(record.phone) : undefined,
    preferredCategories: stringList(record.preferredCategories) ?? [],
    preferredDays: stringList(record.preferredDays) ?? [],
    preferredTimes: stringList(record.preferredTimes) ?? [],
  }
}

/** Id corto y único para una persona acompañada. */
export function newSeniorId() {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

/** Persona activa de un moderador (o null si la cuenta no es de moderador). */
export function activeSenior(account: StoredAccount | null | undefined) {
  if (!account?.active || account.type !== "moderator") return null
  const seniors = account.seniors ?? []
  return seniors.find((item) => item.id === account.activeSeniorId) ?? seniors[0] ?? null
}

/** "María Rodríguez" → "María". */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name
}

/** "María Rodríguez" → "MR". */
export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts
  return letters.map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"
}

export function saveAccount(account: StoredAccount | null) {
  if (!account || !account.active) {
    removeKey(ACCOUNT_KEY)
    return
  }
  writeJson(ACCOUNT_KEY, account)
  updateRegisteredPerson(account)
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

/* Guardadas por persona (moderador): cada persona acompañada tiene su lista. */
const SAVED_BY_SENIOR_KEY = "nexar:guardadas-por-persona"

function loadSavedMap(): Record<string, unknown> {
  const data = readJson(SAVED_BY_SENIOR_KEY)
  return data && typeof data === "object" && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : {}
}

function cleanActivities(data: unknown): Activity[] {
  if (!Array.isArray(data)) return []
  const seen = new Set<string>()
  return data.filter((item): item is Activity => {
    if (!isActivity(item) || seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

/**
 * Guardadas de una persona. Si todavía no tiene lista propia (cuenta del
 * formato anterior o recién creada), arranca con las guardadas generales.
 */
export function loadSavedFor(seniorId: string): Activity[] {
  const map = loadSavedMap()
  return seniorId in map ? cleanActivities(map[seniorId]) : loadSaved()
}

export function saveSavedFor(seniorId: string, saved: Activity[]) {
  writeJson(SAVED_BY_SENIOR_KEY, { ...loadSavedMap(), [seniorId]: saved })
}

export function clearSavedBySenior() {
  removeKey(SAVED_BY_SENIOR_KEY)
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

/* ---------------- Personas mayores y moderadores registrados ---------------- */

/**
 * Cuentas de persona mayor y moderador para poder volver a "Ingresar".
 * Prototipo: se guarda en este navegador, con la contraseña en texto plano.
 */
const PEOPLE_KEY = "nexar:usuarios"

type RegisteredPerson = {
  email: string
  password: string
  account: StoredAccount
  saved?: Activity[]
  savedBySenior?: Record<string, unknown>
  interests?: string[]
}

function loadPeople(): RegisteredPerson[] {
  const data = readJson(PEOPLE_KEY)
  return Array.isArray(data)
    ? data.filter(
        (item): item is RegisteredPerson =>
          Boolean(item) && isString(item.email) && isString(item.password) && Boolean(item.account),
      )
    : []
}

const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export function personEmailTaken(email: string) {
  return loadPeople().some((person) => sameEmail(person.email, email))
}

export function registerPerson(account: StoredAccount, password: string) {
  const people = loadPeople().filter((person) => !sameEmail(person.email, account.email))
  people.push({ email: account.email, password, account })
  writeJson(PEOPLE_KEY, people)
}

/** Mantiene al día los datos de la cuenta registrada (preferencias, personas…). */
export function updateRegisteredPerson(account: StoredAccount) {
  if (account.type === "institution") return
  const people = loadPeople()
  const person = people.find((item) => sameEmail(item.email, account.email))
  if (!person) return
  person.account = account
  writeJson(PEOPLE_KEY, people)
}

/** Al cerrar sesión, se guardan sus guardadas e intereses para cuando vuelva a ingresar. */
export function stashPersonSession(account: StoredAccount) {
  const people = loadPeople()
  const person = people.find((item) => sameEmail(item.email, account.email))
  if (!person) return
  person.account = account
  person.saved = loadSaved()
  person.savedBySenior = loadSavedMap()
  person.interests = loadInterests()
  writeJson(PEOPLE_KEY, people)
}

/** Ingresar con correo y contraseña: devuelve la cuenta y restaura sus guardadas. */
export function loginPerson(email: string, password: string): StoredAccount | null {
  const person = loadPeople().find(
    (item) => sameEmail(item.email, email) && item.password === password,
  )
  if (!person) return null
  saveSaved(cleanActivities(person.saved ?? []))
  writeJson(SAVED_BY_SENIOR_KEY, person.savedBySenior ?? {})
  saveInterests(person.interests ?? [])
  return { ...person.account, active: true }
}

/* ---------------- Editar datos de la cuenta ---------------- */

export type ContactPatch = { name: string; email: string; phone: string }

/**
 * Persona mayor o moderador: cambia nombre, correo y celular, y actualiza su
 * registro en "nexar:usuarios" (si cambia el correo, la misma entrada pasa a
 * usar el nuevo: nunca quedan dos). Devuelve "taken" si el correo nuevo ya
 * es de otra cuenta.
 */
export function updatePersonContact(
  account: StoredAccount,
  patch: ContactPatch,
): "ok" | "taken" {
  const people = loadPeople()
  const changingEmail = !sameEmail(account.email, patch.email)
  if (changingEmail && people.some((item) => sameEmail(item.email, patch.email))) {
    return "taken"
  }
  const next: StoredAccount = { ...account, ...patch }
  const index = people.findIndex((item) => sameEmail(item.email, account.email))
  if (index >= 0) {
    people[index] = { ...people[index], email: patch.email, account: next }
    writeJson(PEOPLE_KEY, people)
  }
  // Los links de recuperación pendientes siguen sirviendo con el correo nuevo.
  if (changingEmail) {
    writeJson(
      RESET_KEY,
      loadResetTokens().map((item) =>
        item.kind === "person" && sameEmail(item.id, account.email)
          ? { ...item, id: patch.email }
          : item,
      ),
    )
  }
  return "ok"
}

export type InstitutionPatch = {
  institutionName: string
  responsibleName: string
  email: string
  phone: string
}

/** Lo mismo que institutionDisplayName/sameInstitution (sin importar ese módulo). */
function normalizeInstitutionName(value: string) {
  return value
    .replace(/\s*·\s*Verificada\s*$/i, "")
    .trim()
    .toLocaleLowerCase("es")
}

const INSTITUTION_ACTIVITIES_KEY = "nexar:actividades-institucion"

function readInstitutionActivities(): Record<string, unknown>[] {
  const data = readJson(INSTITUTION_ACTIVITIES_KEY)
  return Array.isArray(data)
    ? data.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    : []
}

/**
 * Institución: cambia nombre, responsable, email y celular en
 * "nexar:instituciones". El usuario @nexar.com no cambia. Si cambia el
 * nombre, las actividades que cargó pasan a mostrar el nombre nuevo.
 */
export function updateInstitutionData(nexarUser: string, patch: InstitutionPatch) {
  const list = loadInstitutions()
  const index = list.findIndex((item) => item.nexarUser === nexarUser)
  const previousName = index >= 0 ? list[index].institutionName : ""
  if (index >= 0) {
    list[index] = { ...list[index], ...patch }
    saveInstitutions(list)
  }
  if (
    previousName &&
    normalizeInstitutionName(previousName) !== normalizeInstitutionName(patch.institutionName)
  ) {
    const oldKey = normalizeInstitutionName(previousName)
    writeJson(
      INSTITUTION_ACTIVITIES_KEY,
      readInstitutionActivities().map((activity) =>
        isString(activity.institution) &&
        normalizeInstitutionName(activity.institution) === oldKey
          ? { ...activity, institution: patch.institutionName }
          : activity,
      ),
    )
  }
  return index >= 0
}

/* ---------------- Contraseña de persona mayor y moderador ---------------- */

/** Cambia la contraseña. Devuelve false si la actual no coincide. */
export function changePersonPassword(email: string, currentPassword: string, nextPassword: string) {
  const people = loadPeople()
  const person = people.find(
    (item) => sameEmail(item.email, email) && item.password === currentPassword,
  )
  if (!person) return false
  person.password = nextPassword
  writeJson(PEOPLE_KEY, people)
  return true
}

/* ---------------- Recuperar contraseña ---------------- */

/**
 * Link para elegir una contraseña nueva (vence en 1 hora). Prototipo: el
 * token se guarda en este navegador; en la versión final lo genera y lo
 * manda el servidor (mail real con Firebase y WhatsApp).
 */
const RESET_KEY = "nexar:recuperacion"
const RESET_DURATION_MS = 60 * 60 * 1000

type ResetToken = {
  token: string
  kind: "person" | "institution"
  /** Correo (persona mayor / moderador) o usuario @nexar.com (institución). */
  id: string
  expiresAt: string
}

function loadResetTokens(): ResetToken[] {
  const data = readJson(RESET_KEY)
  return Array.isArray(data)
    ? data.filter(
        (item): item is ResetToken =>
          Boolean(item) &&
          isString(item.token) &&
          isString(item.id) &&
          isString(item.expiresAt) &&
          (item.kind === "person" || item.kind === "institution"),
      )
    : []
}

function liveResetTokens() {
  const now = Date.now()
  return loadResetTokens().filter((item) => new Date(item.expiresAt).getTime() > now)
}

function randomToken() {
  const values = new Uint32Array(4)
  try {
    window.crypto.getRandomValues(values)
  } catch {
    for (let i = 0; i < values.length; i += 1) values[i] = Math.floor(Math.random() * 2 ** 32)
  }
  return Array.from(values, (value) => value.toString(36).padStart(7, "0")).join("")
}

/** "ana.perez@gmail.com" → "a***@gmail.com" */
export function maskEmail(email: string) {
  const [user, domain] = email.trim().split("@")
  if (!user || !domain) return "tu correo"
  return `${user[0]}***@${domain}`
}

/** "099 123 456" → "099 *** 456" */
export function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "")
  if (digits.length < 6) return ""
  return `${digits.slice(0, 3)} *** ${digits.slice(-3)}`
}

export type ResetRequest = {
  token: string
  maskedEmail: string
  maskedPhone: string
  name: string
}

/**
 * Pide un link para recuperar la contraseña. Devuelve null si no hay una
 * cuenta con ese dato (la pantalla muestra un mensaje neutro igual).
 */
export function requestPasswordReset(
  identifier: string,
  kind: "person" | "institution",
): ResetRequest | null {
  let target: { id: string; email: string; phone: string; name: string } | null = null
  if (kind === "institution") {
    const user = normalizeNexarUser(identifier)
    const institution = loadInstitutions().find((item) => item.nexarUser === user)
    if (institution) {
      target = {
        id: institution.nexarUser,
        email: institution.email,
        phone: institution.phone,
        name: institution.responsibleName,
      }
    }
  } else {
    const person = loadPeople().find((item) => sameEmail(item.email, identifier))
    if (person && person.account.type !== "institution") {
      target = {
        id: person.email,
        email: person.email,
        phone: person.account.phone,
        name: person.account.name,
      }
    }
  }
  if (!target) return null
  const token = randomToken()
  writeJson(RESET_KEY, [
    // Un link nuevo reemplaza al anterior de la misma cuenta.
    ...liveResetTokens().filter((item) => !(item.kind === kind && item.id === target.id)),
    { token, kind, id: target.id, expiresAt: new Date(Date.now() + RESET_DURATION_MS).toISOString() },
  ])
  return {
    token,
    maskedEmail: maskEmail(target.email),
    maskedPhone: maskPhone(target.phone),
    name: target.name,
  }
}

export type ResetTokenInfo = {
  kind: "person" | "institution"
  /** Usuario @nexar.com o correo, para mostrar en la pantalla. */
  id: string
  name: string
  /** Tipo de cuenta (para abrir "Ingresar" en la opción correcta). */
  accountType: "senior" | "moderator" | "institution"
}

/** Datos del link si sigue vigente, o null si no existe o venció. */
export function checkResetToken(token: string | undefined): ResetTokenInfo | null {
  if (!token) return null
  const entry = liveResetTokens().find((item) => item.token === token)
  if (!entry) return null
  if (entry.kind === "institution") {
    const institution = loadInstitutions().find((item) => item.nexarUser === entry.id)
    return institution
      ? {
          kind: "institution",
          id: institution.nexarUser,
          name: institution.responsibleName,
          accountType: "institution",
        }
      : null
  }
  const person = loadPeople().find((item) => sameEmail(item.email, entry.id))
  return person
    ? {
        kind: "person",
        id: person.email,
        name: person.account.name,
        accountType: person.account.type === "moderator" ? "moderator" : "senior",
      }
    : null
}

/** Guarda la contraseña nueva y da de baja el link. */
export function resetPasswordWithToken(token: string, nextPassword: string) {
  const info = checkResetToken(token)
  if (!info) return false
  if (info.kind === "institution") {
    const list = loadInstitutions()
    const index = list.findIndex((item) => item.nexarUser === info.id)
    if (index < 0) return false
    list[index] = { ...list[index], password: nextPassword }
    saveInstitutions(list)
  } else {
    const people = loadPeople()
    const person = people.find((item) => sameEmail(item.email, info.id))
    if (!person) return false
    person.password = nextPassword
    writeJson(PEOPLE_KEY, people)
  }
  writeJson(
    RESET_KEY,
    liveResetTokens().filter((item) => item.token !== token),
  )
  return true
}

/* ---------------- Eliminar la cuenta ---------------- */

const ENROLLMENTS_KEY = "nexar:inscripciones"

function readEnrollments(): Record<string, unknown>[] {
  const data = readJson(ENROLLMENTS_KEY)
  return Array.isArray(data)
    ? data.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    : []
}

/**
 * Borra la cuenta de este navegador y de su registro:
 * - persona mayor / moderador: entrada de "nexar:usuarios", guardadas,
 *   intereses, personas acompañadas y las inscripciones hechas a nombre de
 *   esas personas (moderador);
 * - institución: entrada de "nexar:instituciones", sus actividades
 *   publicadas y las inscripciones a esas actividades.
 * En todos los casos se cierra la sesión y se dan de baja los links de
 * recuperación pendientes.
 */
export function deleteAccount(account: StoredAccount) {
  if (account.type === "institution") {
    const user = account.nexarUser
    const name = normalizeInstitutionName(account.institutionName || account.name)
    if (user) saveInstitutions(loadInstitutions().filter((item) => item.nexarUser !== user))
    const activities = readInstitutionActivities()
    const removedIds = new Set(
      activities
        .filter(
          (activity) =>
            isString(activity.institution) &&
            normalizeInstitutionName(activity.institution) === name,
        )
        .map((activity) => activity.id)
        .filter(isString),
    )
    writeJson(
      INSTITUTION_ACTIVITIES_KEY,
      activities.filter((activity) => !(isString(activity.id) && removedIds.has(activity.id))),
    )
    if (removedIds.size > 0) {
      writeJson(
        ENROLLMENTS_KEY,
        readEnrollments().filter(
          (item) => !(isString(item.activityId) && removedIds.has(item.activityId)),
        ),
      )
    }
    writeJson(
      RESET_KEY,
      loadResetTokens().filter((item) => !(item.kind === "institution" && item.id === user)),
    )
  } else {
    writeJson(
      PEOPLE_KEY,
      loadPeople().filter((item) => !sameEmail(item.email, account.email)),
    )
    const seniorIds = new Set((account.seniors ?? []).map((item) => item.id))
    if (seniorIds.size > 0) {
      writeJson(
        ENROLLMENTS_KEY,
        readEnrollments().filter(
          (item) => !(isString(item.seniorId) && seniorIds.has(item.seniorId)),
        ),
      )
    }
    writeJson(
      RESET_KEY,
      loadResetTokens().filter(
        (item) => !(item.kind === "person" && sameEmail(item.id, account.email)),
      ),
    )
    // Datos de comunidad (amigos y asistencias) de esta persona o de las que acompaña.
    const owners = new Set(
      account.type === "moderator"
        ? [...seniorIds].map((id) => `persona:${id}`)
        : [`persona:${seniorPersonId(account.email)}`, "senior:dispositivo"],
    )
    const friends = readJson("nexar:amigos")
    if (friends && typeof friends === "object" && !Array.isArray(friends)) {
      const rest = { ...(friends as Record<string, unknown>) }
      owners.forEach((owner) => delete rest[owner])
      writeJson("nexar:amigos", rest)
    }
  }
  removeKey(ACCOUNT_KEY)
  removeKey(SAVED_KEY)
  removeKey(SAVED_BY_SENIOR_KEY)
  removeKey(INTERESTS_KEY)
}

/** Id de la persona mayor de una cuenta (sirve en todos los dispositivos). */
export function seniorPersonId(email: string) {
  return `u-${email.trim().toLowerCase()}`
}

/**
 * ¿El nombre o el correo ya los usa otra cuenta? Las actividades se asocian
 * por nombre de institución, así que dos instituciones no pueden llamarse igual.
 */
export function institutionConflict(
  institutionName: string,
  email: string,
  exceptUser?: string,
): "name" | "email" | null {
  const others = loadInstitutions().filter((item) => item.nexarUser !== exceptUser)
  const key = normalizeInstitutionName(institutionName)
  if (others.some((item) => normalizeInstitutionName(item.institutionName) === key)) return "name"
  if (
    others.some((item) => sameEmail(item.email, email)) ||
    loadPeople().some((item) => sameEmail(item.email, email))
  ) {
    return "email"
  }
  return null
}

/** Cuentas de personas mayores y moderadores registradas (sin contraseñas), para el panel de Astur. */
export function registeredAccounts(): StoredAccount[] {
  return loadPeople().map((person) => ({ ...person.account, email: person.email }))
}
