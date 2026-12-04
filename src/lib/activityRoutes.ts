import { institutionActivityExtra } from "@/lib/institutionActivities"
import { activityDetails, findActivityDetail, type ActivityDetail } from "@/activityDetails"
import { catalogActivities } from "@/catalog"
import { homeCategories } from "@/data/home"
import { artsSimilarActivities, defaultSimilarActivities } from "@/data/similarActivities"
import { slugify } from "@/lib/router"
import { type Activity } from "@/types"

/** Ficha de detalle de una actividad (documentada o armada a partir del catálogo). */
export function buildDetail(activity: Activity): ActivityDetail {
  const byId = activityDetails.find((detail) => detail.activity.id === activity.id)
  if (byId) return byId
  // Actividades cargadas por instituciones: siempre su propia ficha,
  // aunque el nombre coincida con una del catálogo.
  const isInstitutionActivity = Boolean(institutionActivityExtra(activity.id))
  const documentedDetail = isInstitutionActivity
    ? undefined
    : findActivityDetail(activity.name)
  // Misma actividad en otra sede: se reutiliza la descripción de la ficha,
  // pero con el lugar, horario, costo e institución de esta sede.
  if (documentedDetail) {
    const detailCost =
      activity.cost === "Consultar $" ? "Consultar" : activity.cost
    return {
      ...documentedDetail,
      activity,
      detailPlace: activity.place,
      detailSchedule: activity.schedule,
      detailCost,
      cta: activity.cost.includes("Consultar")
        ? "Consultar precio de la actividad"
        : activity.cost === "Gratis"
          ? "Quiero participar"
          : documentedDetail.cta,
    }
  }
  const institutionExtra = institutionActivityExtra(activity.id)
  return {
    activity,
    description:
      institutionExtra?.description ??
      "Conocé la propuesta, el lugar y el horario de esta actividad. Podés guardarla en tu perfil o contactar a la institución para recibir más información.",
    detailPlace: activity.place,
    detailSchedule: activity.schedule,
    detailCost: activity.cost === "Consultar $" ? "Consultar" : activity.cost,
    cta: activity.cost.includes("Consultar")
      ? "Consultar precio de la actividad"
      : activity.cost === "Gratis"
        ? "Quiero participar"
        : "Contratar actividad",
  }
}

/**
 * Todas las actividades que se pueden abrir, en orden de prioridad: la primera
 * que usa un slug se queda con el slug "limpio" (p. ej. "yoga"); las que
 * repiten nombre llevan su id al final para no chocar.
 */
const routableActivities: Activity[] = (() => {
  const seen = new Set<string>()
  return [
    ...activityDetails.map((detail) => detail.activity),
    ...catalogActivities,
    ...artsSimilarActivities,
    ...defaultSimilarActivities,
  ].filter((activity) => {
    if (seen.has(activity.id)) return false
    seen.add(activity.id)
    return true
  })
})()

const slugById = new Map<string, string>()
const activityBySlug = new Map<string, Activity>()

for (const activity of routableActivities) {
  const base = slugify(activity.name) || slugify(activity.id)
  const slug = activityBySlug.has(base)
    ? `${base}-${slugify(activity.id)}`
    : base
  slugById.set(activity.id, slug)
  activityBySlug.set(slug, activity)
}

export function activitySlug(activity: Activity) {
  return slugById.get(activity.id) ?? slugify(`${activity.name}-${activity.id}`)
}

export function findDetailBySlug(slug: string): ActivityDetail | null {
  const activity =
    activityBySlug.get(slug) ??
    // Actividades cargadas por instituciones (se suman al catálogo después).
    catalogActivities.find((item) => activitySlug(item) === slug)
  return activity ? buildDetail(activity) : null
}

export function findActivityByName(name: string, place?: string) {
  // Si se conoce la sede, se prioriza la actividad de esa sede.
  const samePlace = place
    ? routableActivities.find(
        (item) => item.name === name && item.place === place,
      )
    : undefined
  return (
    samePlace ??
    findActivityDetail(name)?.activity ??
    catalogActivities.find((item) => item.name === name) ??
    null
  )
}

const categories = Array.from(
  new Set([
    ...homeCategories.map((category) => category.label),
    ...catalogActivities.map((activity) => activity.category),
  ]),
)

export function categorySlug(category: string) {
  return slugify(category)
}

export function findCategoryBySlug(slug: string) {
  return categories.find((category) => slugify(category) === slug) ?? null
}
