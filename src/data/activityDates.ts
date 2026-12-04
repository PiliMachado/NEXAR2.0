import { institutionActivityExtra } from "@/lib/institutionActivities"
// Fechas de Comienzo / Fin de cada actividad, por id.
// Solo se cargan fechas que ya figuran en la actividad: las charlas de fecha
// única empiezan y terminan el mismo día. Los cursos semanales todavía no
// tienen un rango documentado, así que la ficha muestra "A confirmar".
// No se indica el año porque el catálogo no lo publica.

export type ActivityDates = { start: string; end: string }

export const dateToConfirm = "A confirmar"

const singleDay = (date: string): ActivityDates => ({ start: date, end: date })

export const activityDates: Record<string, ActivityDates> = {
  // Ciclo de charlas UCU Sénior y campus (catálogo: "Comienza: <fecha>").
  "catalog-24": singleDay("16 de septiembre"), // Sentido en la vida
  "catalog-25": singleDay("18 de septiembre"), // Ciencia y religión
  "catalog-26": singleDay("23 de septiembre"), // Leer para vivir mejor
  "catalog-27": singleDay("23 de septiembre"), // Historia natural de la IA
  "catalog-28": singleDay("30 de septiembre"), // Música y salud
  "catalog-29": singleDay("30 de septiembre"), // Uruguay y sus olas migratorias
  "catalog-32": singleDay("6 de octubre"), // 5 conexiones para vivir con sentido
  "catalog-35": singleDay("7 de octubre"), // La brújula de Sócrates
  "catalog-46": singleDay("14 de octubre"), // Política y relato
  "catalog-48": singleDay("3 de noviembre"), // Del Cronos al Kairós
  "catalog-49": singleDay("10 de noviembre"), // Cuidar y hacer rendir mis ahorros
  "catalog-50": singleDay("18 de noviembre"), // Afro Uruguay, Ansina
  "catalog-51": singleDay("25 de noviembre"), // Guerra y paz en Medio Oriente
  "catalog-52": singleDay("27 de noviembre"), // Estimulación cognitiva vejez activa
  "catalog-53": singleDay("16 de diciembre"), // Cierre, proyectar y brindar
}

// Tarjetas de "Actividades similares" que son la misma actividad del catálogo.
const sameActivityAs: Record<string, string> = {
  "similar-yoga": "catalog-1",
  "similar-tango": "catalog-2",
  "similar-music": "catalog-28",
  "similar-gym": "catalog-39",
  "similar-paint": "catalog-4",
  "similar-crochet": "catalog-5",
  "similar-maca": "catalog-37",
  "similar-musical": "catalog-41",
}

export function getActivityDates(id: string): ActivityDates | undefined {
  return activityDates[id] ?? activityDates[sameActivityAs[id] ?? ""]
}

/** Texto de la fila "Comienzo / Fin" de la ficha. */
export function activityDateRange(id: string) {
  const dates = getActivityDates(id)
  if (!dates) return institutionActivityExtra(id)?.dateRange ?? dateToConfirm
  return `${dates.start} / ${dates.end}`
}
