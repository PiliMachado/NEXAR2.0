import { catalogCost, type CatalogActivity } from "./catalog"

export type ActivityDetail = {
  activity: CatalogActivity
  description: string
  detailPlace: string
  detailSchedule: string
  detailCost: string
  cta: string
  ctaTone?: "olive"
  verificationAfterCta?: boolean
}

// Ficha tal como se escribe a mano. Si la actividad está en el catálogo,
// el costo (y el texto del botón que depende de él) se toma de catalog.ts.
type ActivityDetailSource = Omit<ActivityDetail, "activity" | "detailCost" | "cta"> & {
  activity: Omit<CatalogActivity, "cost"> & { cost?: string }
  detailCost?: string
  cta?: string
}

function toDetailCost(cost: string) {
  return cost === "Consultar $" ? "Consultar" : cost
}

function ctaForCost(cost: string) {
  if (cost.includes("Consultar")) return "Consultar precio de la actividad"
  if (cost === "Gratis") return "Quiero participar"
  return "Contratar actividad"
}

function withCatalogCost(source: ActivityDetailSource): ActivityDetail {
  const cost = catalogCost(source.activity.id) ?? source.activity.cost ?? "A confirmar"
  return {
    ...source,
    activity: { ...source.activity, cost },
    detailCost: toDetailCost(cost),
    cta: source.cta ?? ctaForCost(cost),
  }
}

const activityDetailSources: ActivityDetailSource[] = [
  {
    activity: {
      id: "detail-taichi",
      category: "Actividad física",
      name: "Taichi y meditación",
      place: "ASC Miguel Ángel Ungo - Local Externo",
      schedule: "Viernes, 09:15 y 10:45 hs",
      cost: "Consultar $",
      institution: "UNI 3 · Verificada",
      image: "/assets/4a370.png",
    },
    description:
      "En el taller de Tai Chi aprendemos a movernos con más soltura y coordinación, a sentir la respiración y corregir la postura del cuerpo. Se buscan la calma del corazón y una buena respiración a través de movimientos en el lugar y series de caminares que fortalecen las piernas. También se trabaja, sentados, la relajación y la meditación.",
    detailPlace: "ASC Miguel Ángel Ungo - Local Externo",
    detailSchedule: "Viernes, 09:15 y 10:45 hs",
    detailCost: "Consultar",
    cta: "Contratar actividad",
    ctaTone: "olive",
  },
  {
    activity: {
      id: "catalog-1",
      category: "Actividad física",
      name: "Yoga",
      place: "Sede Lavalleja 2121",
      schedule: "Viernes, 16:00 hs",
      institution: "UNI 3 · Verificada",
      image: "/assets/92e7d.png",
    },
    description:
      "El yoga es una ciencia, una disciplina y una técnica destinada a que podamos vivir mejor. Busca la armonía y trabaja el cuerpo y la mente, por lo que se considera un óptimo medio de regeneración psicofísica. Se trabaja con elongación y ejercicios articulares, posturas, ejercicios de respiración y meditaciones guiadas.",
    detailPlace: "Sede Lavalleja 2121",
    detailSchedule: "Viernes, 16:00 hs",
    verificationAfterCta: true,
  },
  {
    activity: {
      id: "catalog-2",
      category: "Actividad física",
      extraCategories: ["Intercambios Culturales"],
      name: "Primeros pasos de Tango",
      place: "Local Externo",
      schedule: "Martes, 14:45 hs",
      institution: "UNI 3 · Verificada",
      image: "/assets/cb3b9.png",
    },
    description:
      "En el taller se realizan los pasos y figuras elementales del tango y la milonga, a cargo de un animador con recorrido en danzas folclóricas y tango en escuelas públicas desde 2011.",
    detailPlace: "Local Externo",
    detailSchedule: "Martes, 14:45 hs",
  },
  {
    activity: {
      id: "catalog-3",
      category: "Arte y Manualidades",
      name: "Tejido",
      place: "Sede Eduardo Acevedo",
      schedule: "Lunes 13:30, Lunes 15:45 y Miércoles 9:30 hs",
      institution: "UNI 3 · Verificada",
      image: "/assets/441d7.png",
    },
    description:
      "El taller es de enseñanza y apoyo sobre el trabajo a realizar en tejido: cada persona elige la prenda que quiere tejer y recibe las pautas necesarias (tipo de aguja y de lana, tipo de punto, cantidad, formas, medidas y diseño), con acompañamiento en el momento que lo necesite.",
    detailPlace: "Sede Eduardo Acevedo",
    detailSchedule: "Lunes 13:30, Lunes 15:45 y Miércoles 9:30 hs",
  },
  {
    activity: {
      id: "catalog-24",
      category: "Intercambios Culturales",
      name: "Sentido en la vida",
      place: "Auditorio San José — UCU Sénior",
      schedule: "16 sept · 15:00 hs",
      institution: "UCU Sénior · Verificada",
      image: "/assets/ce725.png",
    },
    description:
      "Una invitación a explorar las grandes preguntas sobre el propósito y la trascendencia en la vida adulta. A través de lecturas filosóficas y dinámicas grupales, reflexionaremos sobre qué nos da sentido, cómo cultivar una vida significativa y de qué manera nuestras experiencias se transforman en sabiduría. Un espacio íntimo para compartir y descubrir nuevas perspectivas.",
    detailPlace: "Auditorio San José — UCU Sénior",
    detailSchedule: "16 sept · 15:00 hs",
  },
  {
    activity: {
      id: "catalog-25",
      category: "Ciencia",
      name: "Ciencia y religión",
      place: "Campus Punta del Este — UCU",
      schedule: "18 sept · 15:00 hs",
      institution: "Campus Punta del Este · Verificada",
      image: "/assets/f9e9b.png",
    },
    description:
      "¿Son la ciencia y la fe caminos opuestos o complementarios? Este encuentro propone un diálogo abierto entre el pensamiento científico y la espiritualidad, recorriendo desde Galileo hasta los debates contemporáneos sobre cosmología y conciencia. Analizaremos cómo ambas tradiciones buscan respuestas a las preguntas fundamentales de la existencia humana.",
    detailPlace: "Campus Punta del Este — UCU",
    detailSchedule: "18 sept · 15:00 hs",
  },
  {
    activity: {
      id: "catalog-26",
      category: "Literarios y Escritura",
      name: "Leer para vivir mejor",
      place: "Campus Punta del Este — UCU",
      schedule: "23 sept · 15:00 hs",
      institution: "Campus Punta del Este · Verificada",
      image: "/assets/af819.png",
    },
    description:
      "La lectura como herramienta de bienestar emocional y crecimiento personal. En este taller exploraremos textos literarios que nos invitan a reflexionar sobre nuestras propias historias, desarrollar empatía y encontrar consuelo en las palabras. Compartiremos lecturas en voz alta y conversaremos sobre cómo los libros pueden transformar nuestra manera de habitar el mundo.",
    detailPlace: "Campus Punta del Este — UCU",
    detailSchedule: "23 sept · 15:00 hs",
  },
  {
    activity: {
      id: "catalog-27",
      category: "Tecnológicas",
      name: "Historia natural de la IA",
      place: "Auditorio San José — UCU Sénior",
      schedule: "23 sept · 15:00 hs",
      institution: "UCU Sénior · Verificada",
      image: "/assets/60ea7.png",
    },
    description:
      "Un recorrido fascinante por la evolución de la inteligencia artificial, desde los primeros autómatas y las máquinas de Turing hasta ChatGPT y los modelos generativos actuales. Sin tecnicismos, comprenderemos cómo funciona la IA, qué puede y qué no puede hacer, y cuáles son los desafíos éticos que plantea para nuestra sociedad.",
    detailPlace: "Auditorio San José — UCU Sénior",
    detailSchedule: "23 sept · 15:00 hs",
  },
  {
    activity: {
      id: "catalog-28",
      category: "Vivenciales",
      name: "Música y salud",
      place: "Campus Punta del Este — UCU",
      schedule: "30 sept · 15:00 hs",
      institution: "UCU Sénior · Verificada",
      image: "/assets/cbf0f.png",
    },
    description:
      "Descubriremos cómo la música impacta en nuestro cerebro, nuestras emociones y nuestra salud física. Desde la musicoterapia hasta las investigaciones neurocientíficas más recientes, exploraremos por qué escuchar y hacer música reduce el estrés, mejora la memoria y fortalece los vínculos sociales. Incluye ejercicios prácticos de escucha activa.",
    detailPlace: "Campus Punta del Este — UCU",
    detailSchedule: "30 sept · 15:00 hs",
  },
  {
    activity: {
      id: "catalog-4",
      category: "Arte y Manualidades",
      name: "Pintura",
      place: "Sede Eduardo Acevedo",
      schedule: "Jueves, 14:00 hs",
      institution: "UNI 3 · Verificada",
      image: "/assets/558d1.png",
    },
    description:
      "El taller recorre los colores primarios, secundarios y terciarios, la teoría del color aplicada a una imagen, luz y sombras, volumen y textura, y cómo armonizar una obra en tres pasos. También se trabajan distintas técnicas (húmedo sobre húmedo, espátula, veladuras, empastes) y el acabado y enmarcado final de la obra.",
    detailPlace: "Sede Eduardo Acevedo",
    detailSchedule: "Jueves, 14:00 hs",
  },
]

export const activityDetails: ActivityDetail[] =
  activityDetailSources.map(withCatalogCost)

export function findActivityDetail(name: string) {
  return activityDetails.find((detail) => detail.activity.name === name)
}
