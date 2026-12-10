/** Las 9 categorías del directorio (las mismas de los chips del inicio). */
export const categoryOptions = [
  "Actividad física",
  "Arte y Manualidades",
  "Ciencia",
  "Idiomas",
  "Intercambios Culturales",
  "Literarios y Escritura",
  "Lúdicas Cognitivas",
  "Tecnológicas",
  "Vivenciales",
  "Otros",
]

export const relationshipOptions = [
  "Hijo/a",
  "Nieto/a",
  "Familiar",
  "Cuidador/a",
  "Amigo/a",
  "Otro",
]

/** Días: se guarda el nombre completo; el chip muestra la abreviatura. */
export const dayOptions = [
  { value: "Lunes", label: "Lun" },
  { value: "Martes", label: "Mar" },
  { value: "Miércoles", label: "Mié" },
  { value: "Jueves", label: "Jue" },
  { value: "Viernes", label: "Vie" },
  { value: "Sábado", label: "Sáb" },
  { value: "Domingo", label: "Dom" },
]

export const timeOptions = ["Mañana", "Tarde"]

/** Ordena una selección según el orden de las opciones. */
export function sortByOptions(selected: string[], options: string[]) {
  return [...selected].sort((a, b) => options.indexOf(a) - options.indexOf(b))
}

/**
 * Celular uruguayo: 9 dígitos que empiezan con 09. Acepta espacios, guiones
 * y paréntesis, y el prefijo +598 (o 00598) opcional, con o sin el 0.
 * Devuelve el número con formato "099 123 456", o null si no es válido.
 */
export function normalizeUruguayPhone(value: string): string | null {
  let digits = value.replace(/[\s\-().]/g, "")
  const international = /^(\+|00)598/.exec(digits)
  if (international) {
    digits = digits.slice(international[0].length)
    if (/^9\d{7}$/.test(digits)) digits = `0${digits}`
  }
  if (!/^09\d{7}$/.test(digits)) return null
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
}
