/**
 * Busca una dirección en OpenStreetMap (Nominatim) y devuelve el punto del
 * mapa, el barrio y la ciudad. Gratis y sin clave; pensado para pocas
 * búsquedas (una por dirección escrita), como pide su política de uso.
 */
export type GeocodeResult = {
  lat: number
  lon: number
  /** Barrio tal como lo nombra OpenStreetMap (p. ej. "Pocitos"). */
  neighborhood: string | null
  /** Ciudad o localidad. */
  city: string | null
  inMontevideo: boolean
  label: string
}

type NominatimAddress = Partial<
  Record<
    | "suburb"
    | "neighbourhood"
    | "quarter"
    | "city_district"
    | "city"
    | "town"
    | "village"
    | "state",
    string
  >
>

type NominatimPlace = {
  lat: string
  lon: string
  display_name: string
  address?: NominatimAddress
}

function toResult(place: NominatimPlace): GeocodeResult {
  const address = place.address ?? {}
  const city = address.city ?? address.town ?? address.village ?? null
  const inMontevideo = city === "Montevideo" || address.state === "Montevideo"
  return {
    lat: Number(place.lat),
    lon: Number(place.lon),
    neighborhood:
      address.suburb ?? address.neighbourhood ?? address.quarter ?? address.city_district ?? null,
    city,
    inMontevideo,
    label: place.display_name,
  }
}

async function nominatim(path: string, params: Record<string, string>, signal?: AbortSignal) {
  const search = new URLSearchParams({
    format: "jsonv2",
    addressdetails: "1",
    "accept-language": "es",
    ...params,
  })
  const response = await fetch(`https://nominatim.openstreetmap.org/${path}?${search}`, {
    signal,
    headers: { Accept: "application/json" },
  })
  if (!response.ok) throw new Error(`Nominatim ${response.status}`)
  return response.json()
}

/** Saca de la dirección lo que confunde al buscador (código postal, "Departamento de…"). */
function simplify(text: string) {
  return text
    .replace(/\b\d{5}\b/g, " ")
    .replace(/departamento de\s+\w+/gi, " ")
    .replace(/\buruguay\b/gi, " ")
    .replace(/\s*,\s*(,\s*)+/g, ", ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,]+|[\s,]+$/g, "")
}

/**
 * Busca la dirección probando de a poco: tal cual, simplificada y como
 * "calle número" dentro de Montevideo.
 */
export async function geocodeAddress(
  text: string,
  signal?: AbortSignal,
): Promise<GeocodeResult | null> {
  const simple = simplify(text)
  const firstPart = simple.split(",")[0].trim()
  const attempts: Record<string, string>[] = [
    { q: /uruguay/i.test(text) ? text : `${text}, Uruguay` },
    { q: `${simple}, Uruguay` },
    { street: firstPart, city: "Montevideo", country: "Uruguay" },
  ]
  const seen = new Set<string>()
  for (const params of attempts) {
    const key = JSON.stringify(params)
    if (seen.has(key)) continue
    seen.add(key)
    const places = (await nominatim(
      "search",
      { ...params, limit: "1", countrycodes: "uy" },
      signal,
    )) as NominatimPlace[]
    if (places[0]) return toResult(places[0])
  }
  return null
}

/** Qué hay en ese punto del mapa (para cuando mueven el pin). */
export async function reverseGeocode(
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<GeocodeResult | null> {
  const place = (await nominatim(
    "reverse",
    { lat: String(lat), lon: String(lon), zoom: "17" },
    signal,
  )) as NominatimPlace & { error?: string }
  if (!place || place.error) return null
  return toResult(place)
}

/** Mapa de OpenStreetMap listo para un <iframe>, centrado en el punto. */
export function osmEmbedUrl(lat: number, lon: number) {
  const dLon = 0.006
  const dLat = 0.004
  const bbox = [lon - dLon, lat - dLat, lon + dLon, lat + dLat].join(",")
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`
}

/** Compara nombres sin tildes ni mayúsculas. */
export function sameName(a: string, b: string) {
  const clean = (value: string) =>
    value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
  return clean(a) === clean(b)
}
