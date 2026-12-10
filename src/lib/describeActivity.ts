import {
  DESCRIPTION_MAX,
  buildPlaceText,
  daysLabel,
  formatAmount,
  formatLongDate,
  type InstitutionActivityForm,
} from "@/lib/institutionActivities"

// Redacción de la descripción "con IA".
// Prototipo: no hay IA real; se arma un texto cálido en voseo con plantillas
// a partir de lo que contó la institución y de los datos cargados.

const categoryAngles: Record<string, string[]> = {
  "Actividad física": ["moverte a tu ritmo y sentirte mejor", "ganar energía y equilibrio sin exigencias"],
  "Arte y Manualidades": ["crear con tus manos y dejar volar la imaginación", "aprender técnicas nuevas y llevarte tus propias piezas"],
  Ciencia: ["entender el mundo con explicaciones claras", "despertar la curiosidad con temas apasionantes"],
  Idiomas: ["animarte a un idioma nuevo sin presiones", "practicar con frases útiles para viajar y conversar"],
  "Intercambios Culturales": ["conocer otras culturas y compartir la nuestra", "descubrir tradiciones, historias y costumbres"],
  "Literarios y Escritura": ["leer, escribir y compartir historias", "disfrutar de la palabra en buena compañía"],
  "Lúdicas Cognitivas": ["ejercitar la memoria jugando", "pasar un buen rato mientras entrenás la mente"],
  Tecnológicas: ["perderle el miedo al celular y la compu", "aprender a usar la tecnología paso a paso"],
  Vivenciales: ["vivir experiencias nuevas y compartirlas", "encontrarte con otras personas y disfrutar el momento"],
  Otros: ["compartir un buen momento con otras personas", "sumar una propuesta distinta a tu semana"],
}

const openings = [
  (name: string, angle: string) => `${name} es un espacio pensado para ${angle}.`,
  (name: string, angle: string) => `Te invitamos a ${name}, una propuesta para ${angle}.`,
  (name: string, angle: string) => `¿Tenés ganas de ${angle}? ${name} es para vos.`,
]

const fillerWords = /^(eh+|em+|este|bueno|o sea|tipo|y|que)\b[\s,]*/i

/** Limpia lo que se dijo o escribió: espacios, muletillas y puntuación final. */
function cleanNotes(notes: string) {
  let text = notes.replace(/\s+/g, " ").trim()
  let previous = ""
  while (previous !== text) {
    previous = text
    text = text.replace(fillerWords, "")
  }
  return text.replace(/[.,;:\s]+$/, "")
}

function sentence(text: string) {
  const trimmed = text.trim()
  if (!trimmed) return ""
  const capitalized = trimmed.charAt(0).toLocaleUpperCase("es") + trimmed.slice(1)
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`
}

/** Convierte lo contado en una oración. Palabras sueltas → lista; frase → se respeta. */
function notesSentence(notes: string, variant: number) {
  const cleaned = cleanNotes(notes)
  if (!cleaned) return ""
  const parts = cleaned
    .split(/\s*[,;\n]\s*|\s+-\s+/)
    .map((part) => part.trim().toLocaleLowerCase("es"))
    .filter(Boolean)
  const looksLikeKeywords =
    parts.length > 1 ? parts.every((part) => part.split(" ").length <= 3) : cleaned.split(" ").length <= 3
  if (looksLikeKeywords) {
    const list =
      parts.length > 1 ? `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1]}` : parts[0]
    return variant % 2 === 0 ? `Vas a encontrar ${list}.` : `Hay ${list}, en un clima cálido y sin apuros.`
  }
  return sentence(cleaned)
}

function whenText(form: InstitutionActivityForm) {
  if (form.kind === "single" && form.date) return `el ${formatLongDate(form.date)}`
  if (form.days.length > 0) return daysLabel(form.days, form.frequency).toLocaleLowerCase("es")
  return ""
}

function logisticsSentence(form: InstitutionActivityForm, variant: number) {
  const pieces: string[] = []
  const when = whenText(form)
  const place = buildPlaceText(form)
  if (form.modality === "virtual") {
    pieces.push(`Nos conectamos ${when}${place ? ` por ${place.replace(/\s*[(/].*$/, "")}` : ""}`.trim())
  } else if (when || place) {
    pieces.push(`Nos encontramos ${[when, place ? `en ${place}` : ""].filter(Boolean).join(" ")}`)
  }
  if (form.costType === "free") pieces.push("es gratis")
  if (form.costType === "paid" && form.amount) {
    pieces.push(
      form.paymentPeriod === "monthly"
        ? `la cuota es de $${formatAmount(form.amount)} por mes`
        : `cuesta $${formatAmount(form.amount)}`,
    )
  }

  let text = pieces.length > 0 ? sentence(pieces.join(" y ")) : ""
  if (form.costType === "consult") text += " Consultanos por el costo."
  if (form.spotsMode === "limited") {
    text += variant % 2 === 0
      ? ` Hay ${form.spots} cupos: ¡anotate!`
      : ` Los cupos son ${form.spots}, así que no te quedes afuera.`
  } else if (form.spotsMode === "unlimited") {
    text += variant % 2 === 0 ? " ¡Te esperamos!" : " Vení cuando quieras, hay lugar para todos."
  }
  return text.trim()
}

/**
 * Arma una descripción de 2-3 oraciones en voseo.
 * `variant` cambia el giro de las frases (para "Volver a generar").
 */
export function describeActivity(
  form: InstitutionActivityForm,
  notes: string,
  variant = 0,
): string {
  const name = form.name.trim() || "Esta actividad"
  const category = form.categories[0] ?? ""
  const angles = categoryAngles[category] ?? ["compartir, aprender y conocer gente nueva"]
  const angle = angles[variant % angles.length]
  const opening = openings[variant % openings.length](`«${name}»`, angle)
  const middle = notesSentence(notes, variant)
  const closing = logisticsSentence(form, variant)

  // Si se pasa del largo, se van sacando partes hasta que entre.
  const candidates = [
    [opening, middle, closing],
    [opening, middle],
    [middle, closing],
    [opening, closing],
    [opening],
  ]
  for (const parts of candidates) {
    const text = parts.filter(Boolean).join(" ")
    if (text && text.length <= DESCRIPTION_MAX) return text
  }
  return opening.slice(0, DESCRIPTION_MAX)
}

/** Espera simulada para que se sienta como una redacción real. */
export function describeActivityWithDelay(
  form: InstitutionActivityForm,
  notes: string,
  variant = 0,
  delayMs = 1200,
): Promise<string> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(describeActivity(form, notes, variant)), delayMs)
  })
}
