import { getActivityNeighborhood, isMontevideoActivity } from "@/lib/activities"
import { institutionActivityExtra } from "@/lib/institutionActivities"
import { type Activity } from "@/types"

/**
 * Coordenadas para el mapa real. Las sedes del catálogo usan un punto
 * APROXIMADO (centro del barrio o de la sede conocida) hasta confirmar sus
 * direcciones exactas; las que cargan las instituciones usan el punto de la
 * dirección que escribieron.
 */
export const neighborhoodCenters: Record<string, [number, number]> = {
  Centro: [-34.9055, -56.1915],
  "Ciudad Vieja": [-34.9065, -56.2095],
  Cordón: [-34.9010, -56.1770],
  "La Blanqueada": [-34.8855, -56.1545],
  "Parque Batlle": [-34.8950, -56.1555],
  "Parque Rodó": [-34.9130, -56.1665],
  Pocitos: [-34.9110, -56.1500],
  Prado: [-34.8580, -56.2050],
  "Tres Cruces": [-34.8945, -56.1665],
  "Punta Carretas": [-34.9230, -56.1600],
  Buceo: [-34.8990, -56.1300],
  Malvín: [-34.8890, -56.1040],
  "La Comercial": [-34.8875, -56.1750],
  Aguada: [-34.8890, -56.1920],
  Goes: [-34.8830, -56.1800],
  Unión: [-34.8730, -56.1400],
  Carrasco: [-34.8840, -56.0550],
}

/** Sedes con un punto propio (aproximado). */
const venueCoordinates: Record<string, [number, number]> = {
  "Parque Rodó": [-34.9128, -56.1668],
  "Centro Comunal La Blanqueada": [-34.8848, -56.1532],
  "Sede Lavalleja 2121": [-34.8938, -56.1742],
  "Sede Eduardo Acevedo": [-34.9022, -56.1756],
  "Arenal Grande 1448": [-34.8985, -56.1802],
  "Campus 8, Cordón": [-34.9038, -56.1789],
}

function hash(text: string) {
  let value = 0
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0
  return value
}

/** Punto en el mapa de una actividad, o null si es virtual o fuera de Montevideo. */
export function activityCoordinates(activity: Activity): [number, number] | null {
  const extra = institutionActivityExtra(activity.id)
  if (extra?.coordinates) return extra.coordinates
  if (extra && !extra.isMontevideo) return null
  if (!isMontevideoActivity(activity)) return null
  const known = venueCoordinates[activity.place]
  if (known) return known
  const neighborhood = extra?.neighborhood ?? getActivityNeighborhood(activity)
  const [lat, lon] = neighborhoodCenters[neighborhood] ?? neighborhoodCenters.Centro
  // Cada sede del mismo barrio queda en un punto distinto (pero cerca del centro del barrio).
  const seed = hash(activity.place)
  const dLat = (((seed % 100) / 100) - 0.5) * 0.006
  const dLon = ((((seed >>> 8) % 100) / 100) - 0.5) * 0.008
  return [lat + dLat, lon + dLon]
}
