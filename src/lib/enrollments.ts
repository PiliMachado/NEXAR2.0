import { type CatalogActivity } from "@/catalog"
import { institutionActivityExtra } from "@/lib/institutionActivities"

/**
 * Inscripciones y consultas a actividades (prototipo: se guardan en este
 * navegador). Sirven para el contador de lugares "12/30" y para el panel
 * de datos de la institución.
 */
export type EnrollmentKind = "inscripcion" | "pago" | "consulta"

export type Enrollment = {
  activityId: string
  kind: EnrollmentKind
  /** ISO. */
  date: string
  /** Quién se anotó desde este dispositivo. */
  by: "senior" | "moderator" | "demo"
  /** Moderador: id de la persona que anotó (cada persona cuenta aparte). */
  seniorId?: string
  /** Moderador: nombre de la persona que anotó. */
  seniorName?: string
}

/** Persona anotada por un moderador. */
export type EnrolledSenior = { id: string; name: string }

const KEY = "nexar:inscripciones"
const listeners = new Set<() => void>()

export function loadEnrollments(): Enrollment[] {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as Enrollment[]) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveEnrollments(list: Enrollment[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Sin espacio o sin almacenamiento: el contador no se actualiza.
  }
  listeners.forEach((listener) => listener())
}

/** Escucha cambios (para refrescar contadores). Devuelve la función para dejar de escuchar. */
export function onEnrollmentsChange(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Registra una inscripción o consulta. Desde un mismo dispositivo se cuenta
 * una sola vez por actividad, tipo y persona (salvo las de demo): un
 * moderador puede anotar a María y a Jorge en la misma actividad.
 */
export function addEnrollment(
  activityId: string,
  kind: EnrollmentKind,
  by: Enrollment["by"] = "senior",
  date = new Date(),
  senior?: EnrolledSenior,
) {
  const list = loadEnrollments()
  if (
    by !== "demo" &&
    list.some(
      (item) =>
        item.activityId === activityId &&
        item.kind === kind &&
        item.by !== "demo" &&
        item.seniorId === senior?.id,
    )
  ) {
    return false
  }
  const entry: Enrollment = { activityId, kind, by, date: date.toISOString() }
  if (senior) {
    entry.seniorId = senior.id
    entry.seniorName = senior.name
  }
  list.push(entry)
  saveEnrollments(list)
  return true
}

/** Inscripciones y consultas hechas para una persona acompañada (más nuevas primero). */
export function enrollmentsForSenior(seniorId: string) {
  return loadEnrollments()
    .filter((item) => item.seniorId === seniorId)
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function enrollmentsFor(activityId: string) {
  return loadEnrollments().filter((item) => item.activityId === activityId)
}

/** Inscripciones que ocupan lugar (no cuentan las consultas de precio). */
export function isSeatTaken(item: Enrollment) {
  return item.kind === "inscripcion" || item.kind === "pago"
}

// --- Lugares ---------------------------------------------------------------

export type Capacity = {
  /** Personas anotadas. */
  taken: number
  /** Lugares totales; null = sin límite. */
  total: number | null
  /** Consultas de precio (no ocupan lugar). */
  inquiries: number
  /** true si los números del catálogo son de ejemplo (prototipo). */
  sample: boolean
}

function hash(text: string) {
  let value = 0
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0
  return value
}

/**
 * Las actividades del catálogo no tienen cupos cargados todavía: se usan
 * números de ejemplo estables por actividad. Las cargadas por instituciones
 * usan sus cupos reales y arrancan en 0.
 */
export function activityCapacity(activity: Pick<CatalogActivity, "id">): Capacity {
  const own = enrollmentsFor(activity.id)
  const taken = own.filter(isSeatTaken).length
  const inquiries = own.filter((item) => item.kind === "consulta").length
  const extra = institutionActivityExtra(activity.id)
  if (extra) {
    return { taken, total: extra.spots ?? null, inquiries, sample: false }
  }
  const seed = hash(activity.id)
  const total = [20, 25, 30, 35, 40][seed % 5]
  const base = Math.round(total * (0.3 + ((seed >>> 3) % 55) / 100))
  return { taken: Math.min(total, base + taken), total, inquiries, sample: true }
}

/** "12/30" o "12" si no tiene límite. */
export function capacityLabel(capacity: Capacity) {
  return capacity.total === null ? `${capacity.taken}` : `${capacity.taken}/${capacity.total}`
}

export function isFull(capacity: Capacity) {
  return capacity.total !== null && capacity.taken >= capacity.total
}

/** Borra las inscripciones de demo de esas actividades y avisa a las pantallas abiertas. */
export function removeDemoEnrollments(activityIds: string[]) {
  const ids = new Set(activityIds)
  saveEnrollments(
    loadEnrollments().filter((item) => !(item.by === "demo" && ids.has(item.activityId))),
  )
}
