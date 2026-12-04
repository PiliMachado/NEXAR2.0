import { activityDescriptions } from "@/activityDescriptions"
import {
  activityCategories,
  getActivityNeighborhood,
  isMontevideoActivity,
  matchesCostFilters,
} from "@/lib/activities"
import { type Activity, type CostFilter } from "@/types"

// Búsqueda por texto del catálogo: insensible a mayúsculas y acentos, por palabras.
// Cada palabra de la búsqueda tiene que aparecer en algún campo de la actividad
// (nombre, categorías, lugar, barrio, institución o descripción).
// Las palabras de costo ("gratis", "sin costo", "pago", "consultar") se comparan
// con el costo de la actividad: "pintura gratis" encuentra Pintura sin costo.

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

// Frases de costo (ya normalizadas). Las de dos palabras van primero.
const costPhrases: { phrase: string; filter: CostFilter }[] = [
  { phrase: "sin costo", filter: "free" },
  { phrase: "sin cargo", filter: "free" },
  { phrase: "con costo", filter: "paid" },
  { phrase: "a consultar", filter: "consult" },
  { phrase: "gratis", filter: "free" },
  { phrase: "gratuito", filter: "free" },
  { phrase: "gratuita", filter: "free" },
  { phrase: "gratuitos", filter: "free" },
  { phrase: "gratuitas", filter: "free" },
  { phrase: "pago", filter: "paid" },
  { phrase: "paga", filter: "paid" },
  { phrase: "pagos", filter: "paid" },
  { phrase: "pagas", filter: "paid" },
  { phrase: "consultar", filter: "consult" },
]

// Separa de la búsqueda las frases de costo y devuelve el resto del texto.
function splitCostTerms(query: string) {
  let text = ` ${normalizeText(query)} `
  const costs: CostFilter[] = []
  for (const { phrase, filter } of costPhrases) {
    while (text.includes(` ${phrase} `)) {
      text = text.replace(` ${phrase} `, " ")
      costs.push(filter)
    }
  }
  return { text: text.trim(), costs }
}

function toTokens(text: string) {
  const tokens = text.split(" ").filter(Boolean)
  const meaningful = tokens.filter((token) => !stopWords.has(token))
  return meaningful.length > 0 ? meaningful : tokens
}

export function getSearchTokens(query: string) {
  return toTokens(normalizeText(query))
}

function searchFields(activity: Activity) {
  const neighborhood = isMontevideoActivity(activity)
    ? `${getActivityNeighborhood(activity)} Montevideo`
    : ""
  return {
    name: normalizeText(activity.name),
    main: normalizeText(
      `${activityCategories(activity).join(" ")} ${activity.place} ${neighborhood}`,
    ),
    institution: normalizeText(activity.institution),
    description: normalizeText(activityDescriptions[activity.name] ?? ""),
  }
}

// Devuelve 0 si la actividad no coincide; si coincide, un puntaje para ordenar por relevancia.
export function searchScore(activity: Activity, query: string) {
  const { text, costs } = splitCostTerms(query)
  const tokens = text ? toTokens(text) : []
  if (tokens.length === 0 && costs.length === 0) return 1

  // Cada palabra de costo tiene que coincidir con el costo de la actividad.
  if (!costs.every((cost) => matchesCostFilters(activity, [cost]))) return 0

  const fields = searchFields(activity)
  let score = costs.length * 3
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
