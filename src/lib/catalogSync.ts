import { catalogActivities } from "@/catalog"
import { montevideoNeighborhoods, nonMontevideoPlaces, placeNeighborhoods } from "@/lib/activities"
import {
  institutionActivityExtra,
  institutionCatalogActivities,
} from "@/lib/institutionActivities"

// Ids que sumamos al catálogo en la última sincronización.
const addedIds = new Set<string>()

/**
 * Suma al catálogo general las actividades que cargaron las instituciones
 * (guardadas en este navegador) y que Astur ya aprobó: las pendientes y las
 * no aprobadas no se ven en el sitio público. Se modifica el arreglo en el lugar para que
 * listados, búsqueda, mapa y rutas las vean sin cambiar sus imports.
 */
export function syncInstitutionCatalog() {
  for (let index = catalogActivities.length - 1; index >= 0; index -= 1) {
    if (addedIds.has(catalogActivities[index].id)) catalogActivities.splice(index, 1)
  }
  addedIds.clear()

  for (const activity of institutionCatalogActivities()) {
    catalogActivities.push(activity)
    addedIds.add(activity.id)
    const extra = institutionActivityExtra(activity.id)
    if (!extra) continue
    // Barrio real para filtros y mapa.
    if (extra.neighborhood && !placeNeighborhoods[activity.place]) {
      placeNeighborhoods[activity.place] = extra.neighborhood
    }
    // Barrio nuevo (p. ej. Malvín): se suma a los filtros de barrios.
    if (
      extra.isMontevideo &&
      extra.neighborhood &&
      !montevideoNeighborhoods.includes(extra.neighborhood)
    ) {
      montevideoNeighborhoods.push(extra.neighborhood)
    }
    // Sedes fuera de Montevideo (o virtuales) no cuentan como Montevideo.
    if (!extra.isMontevideo && !nonMontevideoPlaces.includes(activity.place)) {
      nonMontevideoPlaces.push(activity.place)
    }
  }
}
