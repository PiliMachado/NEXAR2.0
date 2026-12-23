import { activityDetails } from "@/activityDetails"
import { catalogActivities } from "@/catalog"
import { artsSimilarActivities, defaultSimilarActivities } from "@/data/similarActivities"
import { type Enrollment, isSeatTaken, loadEnrollments } from "@/lib/enrollments"
import { findInstitutionActivity, toCatalogActivity } from "@/lib/institutionActivities"
import { activeSenior, loadInterests, seniorPersonId, type StoredAccount } from "@/lib/storage"
import { type Activity } from "@/types"

/**
 * Comunidad: asistencias y racha 🔥, chat de cada actividad y amigos.
 *
 * Prototipo: todo vive en localStorage de este navegador, en tres claves
 * ("nexar:asistencias", "nexar:amigos", "nexar:chats"). Las pantallas solo
 * usan las funciones de este archivo, así que para pasar a Firebase alcanza
 * con reemplazar las lecturas/escrituras de acá.
 */

const ATTENDANCE_KEY = "nexar:asistencias"
const FRIENDS_KEY = "nexar:amigos"
const CHATS_KEY = "nexar:chats"

// --- Almacenamiento y avisos ---------------------------------------------

const listeners = new Set<() => void>()

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === "object" ? (parsed as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Sin almacenamiento disponible: se ignora.
  }
  listeners.forEach((listener) => listener())
}

/** Escucha cambios de asistencias, chats o amigos (también desde otra pestaña). */
export function onCommunityChange(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key && [ATTENDANCE_KEY, FRIENDS_KEY, CHATS_KEY].includes(event.key)) listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

// --- Personas ---------------------------------------------------------------

/**
 * Persona de la comunidad. `key` la identifica en asistencias, chats y amigos:
 * - "persona:<id>": persona acompañada por un moderador;
 * - "senior:dispositivo": la persona mayor con cuenta en este navegador
 *   (las inscripciones de App no guardan quién es, así que es una por dispositivo);
 * - "demo:<...>": integrantes o anotados de ejemplo.
 */
export type CommunityPerson = {
  key: string
  name: string
  neighborhood?: string
  interests: string[]
  demo?: boolean
}

export const DEVICE_SENIOR_KEY = "senior:dispositivo"

/** La persona que "es" la cuenta activa (persona mayor o persona activa del moderador). */
export function currentPerson(account: StoredAccount | null | undefined): CommunityPerson | null {
  if (!account?.active) return null
  if (account.type === "senior") {
    return {
      key: `persona:${seniorPersonId(account.email)}`,
      name: account.name,
      interests: loadInterests(),
    }
  }
  if (account.type === "moderator") {
    const senior = activeSenior(account)
    if (!senior) return null
    return {
      key: `persona:${senior.id}`,
      name: senior.name,
      neighborhood: senior.neighborhood,
      interests: senior.preferredCategories,
    }
  }
  return null
}

/** Clave de la persona de una inscripción (ver CommunityPerson). */
export function enrollmentPersonKey(enrollment: Enrollment) {
  if (enrollment.seniorId) return `persona:${enrollment.seniorId}`
  if (enrollment.by === "senior") return DEVICE_SENIOR_KEY
  return `demo:${enrollment.activityId}:${enrollment.date}`
}

/** Personas de ejemplo para que el chat y la asistencia tengan movimiento. */
const demoPeople: CommunityPerson[] = [
  { key: "demo:marta", name: "Marta Suárez", neighborhood: "Pocitos", interests: ["Actividad física", "Arte y Manualidades"], demo: true },
  { key: "demo:raul", name: "Raúl Fernández", neighborhood: "Cordón", interests: ["Intercambios Culturales", "Actividad física"], demo: true },
  { key: "demo:elena", name: "Elena Martínez", neighborhood: "Malvín", interests: ["Arte y Manualidades", "Tecnológicas"], demo: true },
  { key: "demo:jorge", name: "Jorge Pereira", neighborhood: "La Blanqueada", interests: ["Actividad física", "Vivenciales"], demo: true },
  { key: "demo:susana", name: "Susana López", neighborhood: "Centro", interests: ["Intercambios Culturales", "Arte y Manualidades"], demo: true },
  { key: "demo:hector", name: "Héctor Rodríguez", neighborhood: "Prado", interests: ["Tecnológicas", "Intercambios Culturales"], demo: true },
]

function hash(text: string) {
  let value = 0
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0
  return value
}

/** 3 integrantes de ejemplo, siempre los mismos para cada actividad. */
export function demoMembersFor(activityId: string): CommunityPerson[] {
  const start = hash(activityId) % demoPeople.length
  return [0, 1, 2].map((offset) => demoPeople[(start + offset * 2) % demoPeople.length])
}

// --- Actividades --------------------------------------------------------------

/** Actividad de una institución que volvió a revisión (no está en el catálogo público). */
function reviewedActivity(activityId: string): Activity | null {
  const loaded = findInstitutionActivity(activityId)
  return loaded ? toCatalogActivity(loaded) : null
}

/** true si la actividad existe pero Astur la está revisando de nuevo. */
export function isUnderReview(activityId: string) {
  return !catalogActivities.some((item) => item.id === activityId) && Boolean(findInstitutionActivity(activityId))
}

/** Busca una actividad por id en el catálogo (incluye las cargadas por instituciones). */
export function findActivityById(activityId: string): Activity | null {
  return (
    catalogActivities.find((item) => item.id === activityId) ??
    activityDetails.find((detail) => detail.activity.id === activityId)?.activity ??
    [...defaultSimilarActivities, ...artsSimilarActivities].find((item) => item.id === activityId) ??
    reviewedActivity(activityId) ??
    null
  )
}

/** Inscripciones (no consultas) de una persona, una por actividad (la más vieja). */
export function enrollmentsOfPerson(personKey: string): Enrollment[] {
  const byActivity = new Map<string, Enrollment>()
  for (const item of loadEnrollments()) {
    if (!isSeatTaken(item) || enrollmentPersonKey(item) !== personKey) continue
    const current = byActivity.get(item.activityId)
    if (!current || item.date < current.date) byActivity.set(item.activityId, item)
  }
  return Array.from(byActivity.values()).sort((a, b) => b.date.localeCompare(a.date))
}

export function isPersonEnrolled(personKey: string, activityId: string) {
  return enrollmentsOfPerson(personKey).some((item) => item.activityId === activityId)
}

/** Personas anotadas a una actividad (para la asistencia), con nombre. */
export function enrolledPeople(activityId: string): CommunityPerson[] {
  const seats = loadEnrollments().filter(
    (item) => item.activityId === activityId && isSeatTaken(item),
  )
  const known = new Map(chatMembersStored(activityId).map((member) => [member.key, member]))
  const people = new Map<string, CommunityPerson>()
  let anonymous = 0
  for (const item of seats) {
    const key = enrollmentPersonKey(item)
    if (people.has(key)) continue
    const name =
      item.seniorName ??
      known.get(key)?.name ??
      `Persona anotada ${(anonymous += 1)}`
    people.set(key, {
      key,
      name,
      neighborhood: known.get(key)?.neighborhood,
      interests: known.get(key)?.interests ?? [],
      demo: item.by === "demo" || undefined,
    })
  }
  // Integrantes de ejemplo del chat: también se pueden marcar (demo).
  for (const member of demoMembersFor(activityId)) {
    if (!people.has(member.key)) people.set(member.key, member)
  }
  return Array.from(people.values())
}

// --- Asistencias y racha -----------------------------------------------------

export type AttendanceStatus = "asistio" | "falto"

export type AttendanceRecord = {
  activityId: string
  /** Día de la clase, "AAAA-MM-DD". */
  date: string
  personKey: string
  personName: string
  status: AttendanceStatus
  /** ISO: cuándo lo marcó la institución. */
  markedAt: string
}

export function loadAttendance(): AttendanceRecord[] {
  const list = readJson<AttendanceRecord[]>(ATTENDANCE_KEY, [])
  return Array.isArray(list) ? list : []
}

/** Asistencias de una clase: personKey → estado. */
export function attendanceForClass(activityId: string, date: string) {
  const map = new Map<string, AttendanceStatus>()
  for (const item of loadAttendance()) {
    if (item.activityId === activityId && item.date === date) map.set(item.personKey, item.status)
  }
  return map
}

/** Marca (o cambia) la asistencia de una persona a una clase. `null` la borra. */
export function markAttendance(
  activityId: string,
  date: string,
  person: Pick<CommunityPerson, "key" | "name">,
  status: AttendanceStatus | null,
) {
  const list = loadAttendance().filter(
    (item) => !(item.activityId === activityId && item.date === date && item.personKey === person.key),
  )
  if (status) {
    list.push({
      activityId,
      date,
      personKey: person.key,
      personName: person.name,
      status,
      markedAt: new Date().toISOString(),
    })
  }
  writeJson(ATTENDANCE_KEY, list)
}

export function attendanceOfPerson(personKey: string) {
  return loadAttendance()
    .filter((item) => item.personKey === personKey)
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** "AAAA-MM-DD" en hora local. */
export function toDayKey(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function fromDayKey(day: string) {
  const [year, month, date] = day.split("-").map(Number)
  return new Date(year, month - 1, date)
}

/** Número de semana (lunes a domingo) contado desde una fecha fija. */
export function weekIndex(date: Date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  // 1970-01-05 fue lunes. Se redondea para evitar saltos por horario de verano.
  return Math.round((monday.getTime() - new Date(1970, 0, 5).getTime()) / (7 * 86_400_000))
}

export type Streak = {
  /** Semanas seguidas con al menos una asistencia (0 si se cortó). */
  current: number
  /** La racha más larga. */
  best: number
  /** true si ya hay una asistencia esta semana. */
  attendedThisWeek: boolean
  /** Total de clases a las que asistió. */
  totalAttended: number
}

/**
 * Racha por semanas: suma 1 🔥 por cada semana (lunes a domingo) con al menos
 * una asistencia. Si pasa una semana completa sin asistencias, se corta. La
 * semana en curso todavía no corta la racha: hay tiempo hasta el domingo.
 */
export function streakFor(personKey: string, today = new Date()): Streak {
  const attended = attendanceOfPerson(personKey).filter((item) => item.status === "asistio")
  const weeks = Array.from(new Set(attended.map((item) => weekIndex(fromDayKey(item.date))))).sort(
    (a, b) => a - b,
  )
  const thisWeek = weekIndex(today)
  let best = 0
  let run = 0
  let previous: number | null = null
  for (const week of weeks) {
    run = previous !== null && week === previous + 1 ? run + 1 : 1
    best = Math.max(best, run)
    previous = week
  }
  const last = weeks[weeks.length - 1]
  const alive = last !== undefined && (last === thisWeek || last === thisWeek - 1)
  return {
    current: alive ? run : 0,
    best,
    attendedThisWeek: last === thisWeek,
    totalAttended: attended.length,
  }
}

export type ActivityProgress = {
  activity: Activity
  enrolledAt: string
  kind: Enrollment["kind"]
  /** Estado según la última clase marcada por la institución. */
  status: "proxima" | "asistio" | "falto"
  attended: number
  missed: number
  lastClass?: string
}

/** "Actividades realizadas" de una persona, con su estado. */
export function activitiesOfPerson(personKey: string): ActivityProgress[] {
  const records = attendanceOfPerson(personKey)
  return enrollmentsOfPerson(personKey).flatMap((enrollment) => {
    const activity = findActivityById(enrollment.activityId)
    if (!activity) return []
    const own = records.filter((item) => item.activityId === enrollment.activityId)
    const last = own[own.length - 1]
    return [
      {
        activity,
        enrolledAt: enrollment.date,
        kind: enrollment.kind,
        status: last ? last.status : "proxima",
        attended: own.filter((item) => item.status === "asistio").length,
        missed: own.filter((item) => item.status === "falto").length,
        lastClass: last?.date,
      } satisfies ActivityProgress,
    ]
  })
}

// --- Chat de la actividad ----------------------------------------------------

export type ChatMessage = {
  id: string
  authorKey: string
  authorName: string
  text: string
  /** ISO. */
  at: string
  /** Mensaje de ejemplo sembrado para la demo. */
  demo?: boolean
}

type ChatRoom = {
  messages: ChatMessage[]
  /** Integrantes reales que entraron al grupo (para conocer su nombre y barrio). */
  members: CommunityPerson[]
  seeded?: boolean
}

type ChatStore = Record<string, ChatRoom>

function loadChats(): ChatStore {
  return readJson<ChatStore>(CHATS_KEY, {})
}

function chatMembersStored(activityId: string) {
  return loadChats()[activityId]?.members ?? []
}

const seedLines = [
  "¡Hola a todos! Qué lindo que seamos varios esta vez.",
  "¡Hola! Yo voy por primera vez, con un poquito de nervios pero con muchas ganas.",
  "¡Bienvenida la gente nueva! El grupo es muy cálido. ¿Alguien sabe si hay que llevar algo?",
  "Yo llevo una botellita de agua y ropa cómoda, con eso alcanza.",
]

function seededRoom(activityId: string): ChatRoom {
  const members = demoMembersFor(activityId)
  // Hora fija (ayer a las 18) para que los mensajes de ejemplo no "se muevan".
  const anchor = new Date()
  anchor.setDate(anchor.getDate() - 1)
  anchor.setHours(18, 0, 0, 0)
  const messages = seedLines.map((text, index) => {
    const author = members[index % members.length]
    return {
      id: `demo-${activityId}-${index}`,
      authorKey: author.key,
      authorName: author.name,
      text,
      at: new Date(anchor.getTime() + index * 23 * 60_000).toISOString(),
      demo: true,
    }
  })
  return { messages, members: [], seeded: true }
}

/** Sala con los mensajes de ejemplo sumados (sin guardar). */
function roomWithSeed(store: ChatStore, activityId: string): ChatRoom {
  const room = store[activityId]
  if (room?.seeded) return room
  return {
    messages: [...seededRoom(activityId).messages, ...(room?.messages ?? [])],
    members: room?.members ?? [],
    seeded: true,
  }
}

/** Mensajes del grupo (incluye mensajes de ejemplo para la demo). Solo lee. */
export function chatMessages(activityId: string): ChatMessage[] {
  return roomWithSeed(loadChats(), activityId).messages
}

/** Integrantes del grupo: los de ejemplo, quienes entraron al chat y los anotados con nombre. */
export function chatMembers(activityId: string): CommunityPerson[] {
  const people = new Map<string, CommunityPerson>()
  for (const member of demoMembersFor(activityId)) people.set(member.key, member)
  for (const member of chatMembersStored(activityId)) people.set(member.key, member)
  for (const item of loadEnrollments()) {
    if (item.activityId !== activityId || !isSeatTaken(item) || !item.seniorName) continue
    const key = enrollmentPersonKey(item)
    if (!people.has(key)) people.set(key, { key, name: item.seniorName, interests: [] })
  }
  return Array.from(people.values())
}

/** Suma (o actualiza) a la persona como integrante del grupo. */
export function joinChat(activityId: string, person: CommunityPerson) {
  const store = loadChats()
  const room = roomWithSeed(store, activityId)
  const others = room.members.filter((member) => member.key !== person.key)
  const existing = room.members.find((member) => member.key === person.key)
  if (existing && existing.name === person.name && existing.neighborhood === person.neighborhood) return
  store[activityId] = { ...room, members: [...others, { ...person, demo: undefined }] }
  writeJson(CHATS_KEY, store)
}

export function sendChatMessage(activityId: string, person: CommunityPerson, text: string) {
  const clean = text.trim().slice(0, 600)
  if (!clean) return null
  const store = loadChats()
  const room = roomWithSeed(store, activityId)
  store[activityId] = room
  const message: ChatMessage = {
    id: `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    authorKey: person.key,
    authorName: person.name,
    text: clean,
    at: new Date().toISOString(),
  }
  room.messages = [...room.messages, message]
  if (!room.members.some((member) => member.key === person.key)) {
    room.members = [...room.members, { ...person, demo: undefined }]
  }
  writeJson(CHATS_KEY, store)
  return message
}

/** Actividades en las que coinciden dos personas (por inscripción o por chat). */
export function sharedActivities(personKey: string, otherKey: string): Activity[] {
  const mine = new Set(enrollmentsOfPerson(personKey).map((item) => item.activityId))
  const chats = loadChats()
  const ids = new Set<string>()
  for (const activityId of mine) {
    const otherEnrolled = isPersonEnrolled(otherKey, activityId)
    const otherInChat =
      demoMembersFor(activityId).some((member) => member.key === otherKey) ||
      (chats[activityId]?.members ?? []).some((member) => member.key === otherKey)
    if (otherEnrolled || otherInChat) ids.add(activityId)
  }
  return Array.from(ids)
    .map(findActivityById)
    .filter((item): item is Activity => item !== null)
}

// --- Amigos --------------------------------------------------------------------

export type Friend = CommunityPerson & {
  /** ISO. */
  addedAt: string
  /** Actividad en cuyo chat se conocieron. */
  metAt?: string
}

type FriendStore = Record<string, Friend[]>

/** Amigos de una persona (más nuevos primero). */
export function loadFriends(ownerKey: string): Friend[] {
  const list = readJson<FriendStore>(FRIENDS_KEY, {})[ownerKey]
  return Array.isArray(list) ? [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt)) : []
}

export function isFriend(ownerKey: string, friendKey: string) {
  return loadFriends(ownerKey).some((item) => item.key === friendKey)
}

export function addFriend(ownerKey: string, friend: CommunityPerson, metAt?: string) {
  if (ownerKey === friend.key) return
  const store = readJson<FriendStore>(FRIENDS_KEY, {})
  const list = (store[ownerKey] ?? []).filter((item) => item.key !== friend.key)
  list.push({ ...friend, addedAt: new Date().toISOString(), metAt })
  store[ownerKey] = list
  writeJson(FRIENDS_KEY, store)
}

export function removeFriend(ownerKey: string, friendKey: string) {
  const store = readJson<FriendStore>(FRIENDS_KEY, {})
  store[ownerKey] = (store[ownerKey] ?? []).filter((item) => item.key !== friendKey)
  writeJson(FRIENDS_KEY, store)
}

// --- Compartir -------------------------------------------------------------------

/** Texto para compartir una actividad por WhatsApp. */
export function shareText(activity: { name: string }, schedule: string, place: string, link: string) {
  return `Mirá esta actividad en NEXAR: ${activity.name} · ${schedule} · ${place} ${link}`
}

export function whatsappShareUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
