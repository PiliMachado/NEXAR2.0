/**
 * Fotos para las actividades que cargan las instituciones:
 * - Buscar: fotos libres de Openverse (licencias Creative Commons, sin clave).
 * - Crear con IA: imagen generada por Pollinations (servicio gratuito, sin clave).
 * Ambas devuelven URLs públicas, así no ocupan el guardado del navegador.
 */

export type FoundPhoto = {
  id: string
  url: string
  thumbnail: string
  title: string
  /** "Foto: Autor · CC BY 2.0" */
  credit: string
}

type OpenverseImage = {
  id: string
  url: string
  thumbnail?: string
  title?: string
  creator?: string
  license?: string
  license_version?: string
}

export async function searchPhotos(query: string, signal?: AbortSignal): Promise<FoundPhoto[]> {
  const params = new URLSearchParams({
    q: query,
    page_size: "12",
    // Fotos que se pueden usar en un sitio (incluso con fines comerciales).
    license_type: "commercial",
    category: "photograph",
    mature: "false",
  })
  const response = await fetch(`https://api.openverse.org/v1/images/?${params}`, { signal })
  if (!response.ok) throw new Error(`Openverse ${response.status}`)
  const data = (await response.json()) as { results?: OpenverseImage[] }
  return (data.results ?? []).map((image) => ({
    id: image.id,
    url: image.url,
    thumbnail: image.thumbnail ?? image.url,
    title: image.title ?? "Foto",
    credit: `Foto: ${image.creator ?? "autor desconocido"} · CC ${(image.license ?? "").toUpperCase()} ${image.license_version ?? ""}`.trim(),
  }))
}

/** Palabras en inglés para cada categoría (Openverse busca mejor en inglés). */
const categoryQueries: Record<string, string> = {
  "Actividad física": "seniors exercise class",
  "Arte y Manualidades": "seniors painting art class",
  Ciencia: "science lecture audience",
  Idiomas: "language class adults",
  "Intercambios Culturales": "people talking community",
  "Literarios y Escritura": "reading books club",
  "Lúdicas Cognitivas": "board games seniors",
  Tecnológicas: "seniors using tablet",
  Vivenciales: "seniors friends outdoors",
  Otros: "community gathering",
}

/** Búsquedas sugeridas: texto que se ve en el botón → lo que se busca. */
export function suggestedSearches(category: string | undefined, name: string) {
  const list: { label: string; query: string }[] = []
  if (name.trim()) list.push({ label: name.trim(), query: name.trim() })
  if (category && categoryQueries[category]) {
    list.push({ label: category, query: categoryQueries[category] })
  }
  list.push({ label: "Personas mayores", query: "elderly people smiling" })
  list.push({ label: "Grupo de amigos", query: "group of older friends" })
  return list
}

export type ImageStyle = "foto" | "ilustracion" | "acuarela"

const styleWords: Record<ImageStyle, string> = {
  foto: "fotografía realista, luz natural cálida",
  ilustracion: "ilustración plana, colores suaves celeste y amarillo",
  acuarela: "pintura en acuarela, tonos suaves",
}

/** Texto inicial para pedirle la imagen a la IA. */
export function defaultImagePrompt(name: string, category?: string) {
  const what = name.trim() || category || "una actividad en grupo"
  return `Personas mayores disfrutando de ${what}, en grupo, ambiente cálido y alegre`
}

/** URL de la imagen generada (la misma semilla devuelve la misma imagen). */
export function generatedImageUrl(prompt: string, style: ImageStyle, seed: number) {
  const full = `${prompt}. ${styleWords[style]}. Sin texto ni letras.`
  const params = new URLSearchParams({
    width: "800",
    height: "600",
    nologo: "true",
    seed: String(seed),
  })
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(full)}?${params}`
}
