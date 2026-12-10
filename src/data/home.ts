import { catalogCost } from "@/catalog"

// El costo sale siempre del catálogo (catalog.ts) para no duplicarlo.
const costOf = (catalogId: string) => catalogCost(catalogId) ?? "A confirmar"

export const homeCategories = [
  { label: "Actividad física", icon: "351bf.svg" },
  { label: "Arte y Manualidades", icon: "c7a1a.svg" },
  { label: "Ciencia", icon: "ce317.svg" },
  { label: "Idiomas", icon: "988a2.svg" },
  { label: "Intercambios Culturales", icon: "6cb7a.svg" },
  { label: "Literarios y Escritura", icon: "30abe.svg" },
  { label: "Lúdicas Cognitivas", icon: "3c280.svg" },
  { label: "Tecnológicas", icon: "1cca9.svg" },
  { label: "Vivenciales", icon: "99902.svg" },
  { label: "Otros", icon: "otros.svg" },
]

export const homeActivities = [
  {
    id: "home-yoga",
    category: "Actividad física",
    name: "Yoga",
    place: "Centro Comunal La Blanqueada",
    schedule: "Mar y jue · 10:00 hs",
    cost: costOf("catalog-54"),
    image: "/assets/92e7d.png",
  },
  {
    id: "home-painting",
    category: "Arte y Manualidades",
    name: "Pintura",
    place: "Parque Rodó",
    schedule: "Miércoles · 15:00 hs",
    cost: costOf("catalog-55"),
    image: "/assets/558d1.png",
  },
  {
    id: "home-tango",
    category: "Intercambios Culturales",
    name: "Primeros pasos de Tango",
    place: "Campus 8, Cordón",
    schedule: "Martes · 14:45 hs",
    cost: costOf("catalog-56"),
    image: "/assets/cb3b9.png",
  },
  {
    id: "home-crochet",
    category: "Arte y Manualidades",
    name: "Crochet",
    place: "Sede Eduardo Acevedo",
    schedule: "Martes · 14:30 hs",
    cost: costOf("catalog-5"),
    image: "/assets/b9558.png",
  },
]
