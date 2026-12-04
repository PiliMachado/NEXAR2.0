import { type Activity } from "@/types"
import { catalogCost } from "@/catalog"

// El costo sale siempre del catálogo (catalog.ts) para no duplicarlo.
const costOf = (catalogId: string) => catalogCost(catalogId) ?? "A confirmar"

export const defaultSimilarActivities: Activity[] = [
  {
    id: "similar-yoga",
    category: "Actividad física",
    name: "Yoga",
    place: "UNI 3",
    schedule: "Viernes, 16:00 hs",
    cost: costOf("catalog-1"),
    institution: "UNI 3 · Verificada",
    image: "/assets/92e7d.png",
  },
  {
    id: "similar-tango",
    category: "Actividad física",
    name: "Primeros pasos de Tango",
    place: "UNI 3",
    schedule: "Martes, 14:45 hs",
    cost: costOf("catalog-2"),
    institution: "UNI 3 · Verificada",
    image: "/assets/cb3b9.png",
  },
  {
    id: "similar-music",
    category: "Vivenciales",
    name: "Música y salud",
    place: "UCU Sénior",
    schedule: "30 sept · 15:00 hs",
    cost: costOf("catalog-28"),
    institution: "UCU Sénior · Verificada",
    image: "/assets/cbf0f.png",
  },
  {
    id: "similar-gym",
    category: "Lúdicas Cognitivas",
    name: "Gimnasia mental Sénior",
    place: "UCU Sénior",
    schedule: "Viernes · 15:00 a 16:20 hs",
    cost: costOf("catalog-39"),
    institution: "UCU Sénior · Verificada",
    image: "/assets/315a7.png",
  },
]

export const artsSimilarActivities: Activity[] = [
  {
    id: "similar-paint",
    category: "Arte y Manualidades",
    name: "Pintura",
    place: "UNI 3",
    schedule: "Jueves, 14:00 hs",
    cost: costOf("catalog-4"),
    institution: "UNI 3 · Verificada",
    image: "/assets/558d1.png",
  },
  {
    id: "similar-crochet",
    category: "Arte y Manualidades",
    name: "Crochet",
    place: "UNI 3",
    schedule: "Martes, 14:30 hs",
    cost: costOf("catalog-5"),
    institution: "UNI 3 · Verificada",
    image: "/assets/b9558.png",
  },
  {
    id: "similar-maca",
    category: "Intercambios Culturales",
    name: "Arte y Modernidad: desde el MACA",
    place: "UCU Sénior",
    schedule: "Jueves · 15:00 a 16:20 hs",
    cost: costOf("catalog-37"),
    institution: "UCU Sénior · Verificada",
    image: "/assets/4d012.png",
  },
  {
    id: "similar-musical",
    category: "Intercambios Culturales",
    name: "La experiencia musical",
    place: "UCU Sénior",
    schedule: "Martes · 13:50 a 15:10 hs",
    cost: costOf("catalog-41"),
    institution: "UCU Sénior · Verificada",
    image: "/assets/c028a.png",
  },
]
