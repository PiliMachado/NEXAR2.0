import { catalogActivities, type CatalogActivity } from "@/catalog"
import {
  activityCategories,
  getActivityNeighborhood,
  isMontevideoActivity,
} from "@/lib/activities"
import { activityCapacity } from "@/lib/enrollments"
import { type SeniorProfile } from "@/types"

/**
 * Recomendaciones para la persona que acompaña un moderador: actividades del
 * catálogo que coinciden con sus categorías, días y momento del día. Sin
 * preferencias, se muestran las más populares (más lugares ocupados).
 */

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
}

/** Cómo aparece cada día en los horarios: "Todos los viernes", "Mar y jue"… */
const dayPatterns: Record<string, RegExp> = {
  Lunes: /\blun/,
  Martes: /\bmar(tes|\b)/,
  Miércoles: /\bmie/,
  Jueves: /\bjue/,
  Viernes: /\bvie/,
  Sábado: /\bsab/,
  Domingo: /\bdom/,
}

export function matchesDay(schedule: string, day: string) {
  const pattern = dayPatterns[day]
  return pattern ? pattern.test(normalize(schedule)) : false
}

/** "Mañana" antes de las 13 h, "Tarde" desde las 13 h. */
export function scheduleMoment(schedule: string): "Mañana" | "Tarde" | null {
  const match = /(\d{1,2})[:.](\d{2})/.exec(schedule)
  if (!match) return null
  return Number(match[1]) < 13 ? "Mañana" : "Tarde"
}

function popularity(activity: CatalogActivity) {
  const capacity = activityCapacity(activity)
  return capacity.total ? capacity.taken / capacity.total : capacity.taken / 40
}

function uniqueByName(list: CatalogActivity[]) {
  const seen = new Set<string>()
  return list.filter((activity) => {
    const key = `${activity.name}|${activity.place}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export type Recommendation = {
  activities: CatalogActivity[]
  /** true si se eligieron por sus gustos; false si son las más populares. */
  personalized: boolean
}

export function recommendFor(senior: SeniorProfile, limit = 6): Recommendation {
  const pool = uniqueByName(catalogActivities)
  const { preferredCategories: categories, preferredDays: days, preferredTimes: times } =
    senior
  const hasPreferences = categories.length + days.length + times.length > 0

  const byPopularity = [...pool].sort((a, b) => popularity(b) - popularity(a))
  if (!hasPreferences) {
    return { activities: byPopularity.slice(0, limit), personalized: false }
  }

  const scored = pool
    .map((activity) => {
      const categoryHit =
        categories.length === 0 ||
        activityCategories(activity).some((item) => categories.includes(item))
      const dayHit = days.length === 0 || days.some((day) => matchesDay(activity.schedule, day))
      const moment = scheduleMoment(activity.schedule)
      const timeHit = times.length === 0 || (moment !== null && times.includes(moment))
      const nearHit =
        Boolean(senior.neighborhood) &&
        isMontevideoActivity(activity) &&
        getActivityNeighborhood(activity) === senior.neighborhood
      const score =
        (categoryHit ? 4 : 0) + (dayHit ? 2 : 0) + (timeHit ? 1 : 0) + (nearHit ? 1 : 0)
      return { activity, categoryHit, score }
    })
    // Si eligió categorías, solo se recomiendan de esas categorías.
    .filter((item) => item.categoryHit && item.score > 0)
    .sort((a, b) => b.score - a.score || popularity(b.activity) - popularity(a.activity))
    .map((item) => item.activity)

  const result = scored.slice(0, limit)
  // Si hay pocas coincidencias, se completa con las más populares.
  for (const activity of byPopularity) {
    if (result.length >= 3) break
    if (!result.includes(activity)) result.push(activity)
  }
  return { activities: result, personalized: scored.length > 0 }
}
