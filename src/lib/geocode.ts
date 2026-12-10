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

export async function geocodeAddress(
  text: string,
  signal?: AbortSignal,
): Promise<GeocodeResult | null> {
  const query = /uruguay/i.test(text) ? text : `${text}, Uruguay`
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    addressdetails: "1",
    limit: "1",
    countrycodes: "uy",
    "accept-language": "es",
  })
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${params}`,
    { signal, headers: { Accept: "application/json" } },
  )
  if (!response.ok) throw new Error(`Nominatim ${response.status}`)
  const places = (await response.json()) as NominatimPlace[]
  const place = places[0]
  if (!place) return null
  const address = place.address ?? {}
  const city = address.city ?? address.town ?? address.village ?? null
  const inMontevideo =
    city === "Montevideo" || address.state === "Montevideo"
  return {
    lat: Number(place.lat),
    lon: Number(place.lon),
    neighborhood:
      address.suburb ??
      address.neighbourhood ??
      address.quarter ??
      address.city_district ??
      null,
    city,
    inMontevideo,
    label: place.display_name,
  }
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
