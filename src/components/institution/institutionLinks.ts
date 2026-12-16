import { activitySlug } from "@/lib/activityRoutes"
import {
  addEnrollment,
  loadEnrollments,
  isSeatTaken,
  type EnrollmentKind,
} from "@/lib/enrollments"
import { toCatalogActivity, type InstitutionActivity } from "@/lib/institutionActivities"

/** Slug público de una actividad cargada (el mismo que usa el listado). */
export function institutionActivitySlug(activity: InstitutionActivity) {
  return activitySlug(toCatalogActivity(activity))
}

/** Lleva al listado de todas las actividades con esta resaltada. */
export function goToPublicActivity(activity: InstitutionActivity) {
  window.location.hash = `#/actividades?destacar=${encodeURIComponent(institutionActivitySlug(activity))}`
}

// --- Datos de demo (prototipo) ------------------------------------------------

const ENROLLMENTS_KEY = "nexar:inscripciones"

function randomInt(min: number, max: number) {
  return min + Math.floor(Math.random() * (max - min + 1))
}

/**
 * Agrega entre 5 y 15 anotaciones/consultas de demo repartidas en los últimos
 * 14 días, sin pasarse de los lugares de cada actividad. Devuelve cuántas sumó.
 */
export function simulateDemoEnrollments(activities: InstitutionActivity[]) {
  if (activities.length === 0) return 0
  const all = loadEnrollments()
  const taken = new Map<string, number>()
  activities.forEach((activity) => {
    taken.set(
      activity.id,
      all.filter((item) => item.activityId === activity.id && isSeatTaken(item)).length,
    )
  })

  const amount = randomInt(5, 15)
  const now = Date.now()
  let added = 0
  for (let index = 0; index < amount; index += 1) {
    const activity = activities[randomInt(0, activities.length - 1)]
    const { details } = activity
    const limit = details.spotsMode === "limited" ? details.spots : null
    const current = taken.get(activity.id) ?? 0
    let kind: EnrollmentKind = Math.random() < 0.25 ? "consulta" : "inscripcion"
    if (kind === "inscripcion" && details.costType === "paid") kind = "pago"
    // Sin lugares: la persona solo consulta.
    if (kind !== "consulta" && limit !== null && current >= limit) kind = "consulta"
    if (kind !== "consulta") taken.set(activity.id, current + 1)

    const daysAgo = randomInt(0, 13)
    const date = new Date(now - daysAgo * 86_400_000)
    date.setHours(randomInt(9, 20), randomInt(0, 59), 0, 0)
    if (date.getTime() > now) date.setTime(now - randomInt(1, 60) * 60_000)
    addEnrollment(activity.id, kind, "demo", date)
    added += 1
  }
  return added
}

/**
 * Borra solo las anotaciones de demo de estas actividades.
 * (enrollments.ts no tiene una función para borrar: se escribe la misma clave.)
 */
export function clearDemoEnrollments(activityIds: string[]) {
  const ids = new Set(activityIds)
  const rest = loadEnrollments().filter((item) => !(item.by === "demo" && ids.has(item.activityId)))
  try {
    window.localStorage.setItem(ENROLLMENTS_KEY, JSON.stringify(rest))
  } catch {
    // Sin almacenamiento: no hay nada que borrar.
  }
}
