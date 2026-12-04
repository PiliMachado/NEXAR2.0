import { type Activity, type CatalogFilters, type CostFilter } from "@/types"

export const emptyCatalogFilters: CatalogFilters = {
  costs: [],
  institutions: [],
  days: [],
  neighborhoods: [],
}

export const nonMontevideoPlaces = ["Punta del Este", "Campus Salto", "Virtual", "Zoom"]

export function isMontevideoActivity(activity: Activity) {
  return !nonMontevideoPlaces.some((place) => activity.place.includes(place))
}

export function matchesCostFilters(activity: Activity, filters: CostFilter[]) {
  if (filters.length === 0) return true

  return filters.some((filter) => {
    if (filter === "free") {
      return activity.cost.includes("Gratis") || activity.cost.includes("Sin costo")
    }
    if (filter === "consult") return activity.cost.includes("Consultar")
    return !activity.cost.includes("Gratis") &&
      !activity.cost.includes("Sin costo") &&
      !activity.cost.includes("Consultar")
  })
}

export function matchesCatalogFilters(activity: Activity, filters: CatalogFilters) {
  if (!matchesCostFilters(activity, filters.costs)) return false

  if (
    filters.institutions.length > 0 &&
    !filters.institutions.some((institution) =>
      activity.institution.includes(institution),
    )
  ) {
    return false
  }

  if (
    filters.days.length > 0 &&
    !filters.days.some((day) =>
      activity.schedule.toLocaleLowerCase("es").includes(
        day.toLocaleLowerCase("es"),
      ),
    )
  ) {
    return false
  }

  return (
    filters.neighborhoods.length === 0 ||
    (isMontevideoActivity(activity) &&
      filters.neighborhoods.includes(getActivityNeighborhood(activity)))
  )
}

export const placePositions: Record<string, [number, number]> = {
  "Sede Lavalleja 2121": [45, 33],
  "Sede Eduardo Acevedo": [42, 48],
  "Sede Alondra Bayley": [57, 38],
  "Arenal Grande 1448": [48, 43],
  "UCU Sénior Montevideo": [35, 65],
  "Auditorio San José": [37, 63],
  "Auditorio San José — UCU Sénior": [37, 63],
  "Auditorio Semprún": [31, 67],
  "Sala Bauzá, Sacré-Cœur": [67, 48],
  "Centro Comunal La Blanqueada": [68, 36],
  "Parque Rodó": [50, 70],
  "Campus 8, Cordón": [44, 57],
  "Local Externo": [60, 54],
  "ASC Miguel Ángel Ungo - Local Externo": [63, 58],
  "Presencial / Virtual": [53, 45],
}

export const montevideoNeighborhoods = [
  "Centro",
  "Cordón",
  "La Blanqueada",
  "Parque Batlle",
  "Parque Rodó",
  "Pocitos",
  "Prado",
  "Tres Cruces",
]

export const placeNeighborhoods: Record<string, string> = {
  "Sede Lavalleja 2121": "Tres Cruces",
  "Sede Eduardo Acevedo": "Cordón",
  "Sede Alondra Bayley": "Centro",
  "Arenal Grande 1448": "Cordón",
  "UCU Sénior Montevideo": "Parque Rodó",
  "Auditorio San José": "Cordón",
  "Auditorio San José — UCU Sénior": "Cordón",
  "Auditorio Semprún": "Pocitos",
  "Sala Bauzá, Sacré-Cœur": "Pocitos",
  "Centro Comunal La Blanqueada": "La Blanqueada",
  "Parque Rodó": "Parque Rodó",
  "Campus 8, Cordón": "Cordón",
  "Local Externo": "Centro",
  "ASC Miguel Ángel Ungo - Local Externo": "Centro",
  "Presencial / Virtual": "Centro",
}

export function getActivityNeighborhood(activity: Activity) {
  return placeNeighborhoods[activity.place] ?? "Centro"
}

// Posición aproximada de cada barrio sobre la imagen del mapa (en % del ancho y alto).

export const neighborhoodMapPositions: Record<string, [number, number]> = {
  Centro: [10, 86],
  Cordón: [24, 74],
  "La Blanqueada": [49, 30],
  "Parque Batlle": [50, 58],
  "Parque Rodó": [36, 91],
  Pocitos: [51, 83],
  Prado: [22, 12],
  "Tres Cruces": [34, 55],
}

export function getMapPosition(activity: Activity): [number, number] {
  const base = neighborhoodMapPositions[getActivityNeighborhood(activity)] ?? [50, 50]
  const seed = activity.id.split("").reduce((total, char) => total + char.charCodeAt(0), 0)
  return [
    Math.max(4, Math.min(96, base[0] + ((seed % 7) - 3) * 3)),
    Math.max(6, Math.min(94, base[1] + ((seed % 5) - 2) * 4)),
  ]
}

export const monthNames = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]

// Fechas de ejemplo, estables por actividad (inicio en abril-junio, 3 a 6 meses de duración).

export function activityDateRange(name: string) {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 100000
  const startMonth = 3 + (hash % 3)
  const startDay = 1 + (hash % 20)
  const duration = 3 + (hash % 4)
  const endMonth = startMonth + duration
  const endDay = Math.min(28, startDay + 7)
  const format = (day: number, month: number) =>
    `${day} de ${monthNames[month % 12]} de 2026`
  return `${format(startDay, startMonth)} / ${format(endDay, endMonth)}`
}
