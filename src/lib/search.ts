import { activityDescriptions } from "@/activityDescriptions"
import {
  getActivityNeighborhood,
  isMontevideoActivity,
  matchesCostFilters,
} from "@/lib/activities"
import { type Activity } from "@/types"

// Búsqueda por texto del catálogo: insensible a mayúsculas y acentos, por palabras.
// Cada palabra de la búsqueda tiene que aparecer en algún campo de la actividad
// (nombre, categoría, lugar, barrio, institución o descripción).

export type SortOption = "suggested" | "name" | "free"

export const sortOptions: { value: SortOption; label: string }[] = [
  { value: "suggested", label: "Sugeridas" },
  { value: "name", label: "Nombre (A-Z)" },
  { value: "free", label: "Sin costo primero" },
]

const stopWords = new Set([
  "a", "al", "con", "de", "del", "el", "en", "la", "las", "los", "para", "por", "y",
])

export function normalizeText(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase("es")
    .replace(/[^a-z0-9ñ$]+/g, " ")
    .trim()
}

export function getSearchTokens(query: string) {
  const tokens = normalizeText(query).split(" ").filter(Boolean)
  const meaningful = tokens.filter((token) => !stopWords.has(token))
  return meaningful.length > 0 ? meaningful : tokens
}

function searchFields(activity: Activity) {
  const neighborhood = isMontevideoActivity(activity)
    ? `${getActivityNeighborhood(activity)} Montevideo`
    : ""
  return {
    name: normalizeText(activity.name),
    main: normalizeText(
      `${activity.category} ${activity.place} ${neighborhood}`,
    ),
    institution: normalizeText(activity.institution),
    description: normalizeText(activityDescriptions[activity.name] ?? ""),
  }
}

// Devuelve 0 si la actividad no coincide; si coincide, un puntaje para ordenar por relevancia.
export function searchScore(activity: Activity, query: string) {
  const tokens = getSearchTokens(query)
  if (tokens.length === 0) return 1

  const fields = searchFields(activity)
  let score = 0
  for (const token of tokens) {
    if (fields.name.includes(token)) score += 4
    else if (fields.main.includes(token)) score += 3
    else if (fields.institution.includes(token)) score += 2
    else if (fields.description.includes(token)) score += 1
    else return 0
  }
  return score
}

export function matchesSearch(activity: Activity, query: string) {
  return searchScore(activity, query) > 0
}

function isFree(activity: Activity) {
  return matchesCostFilters(activity, ["free"])
}

// Ordena sin modificar la lista original. Con "suggested" respeta el orden recibido,
// salvo que haya búsqueda: ahí pone primero las que coinciden en el nombre.
export function sortActivities<T extends Activity>(
  activities: T[],
  sort: SortOption,
  query = "",
) {
  const list = [...activities]
  if (sort === "name") {
    return list.sort((first, second) =>
      first.name.localeCompare(second.name, "es", { sensitivity: "base" }),
    )
  }
  if (sort === "free") {
    return list.sort(
      (first, second) => Number(isFree(second)) - Number(isFree(first)),
    )
  }
  if (getSearchTokens(query).length === 0) return list
  return list.sort(
    (first, second) => searchScore(second, query) - searchScore(first, query),
  )
}

export function activitiesLabel(count: number) {
  return count === 1 ? "1 actividad" : `${count} actividades`
}
