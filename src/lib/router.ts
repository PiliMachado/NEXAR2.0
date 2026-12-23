import { type Screen } from "@/types"

/**
 * Rutas con hash (#/...) para que funcionen en cualquier hosting estático
 * y desde un código QR, sin configurar el servidor.
 */
export type Route =
  | { screen: "home" }
  | { screen: "allActivities"; query?: string; highlight?: string }
  | { screen: "activities"; category: string }
  | { screen: "detail"; slug: string }
  | { screen: "payment"; slug: string }
  | { screen: "confirmation"; slug: string }
  | { screen: "profile" }
  | { screen: "how" }
  | { screen: "about" }
  | { screen: "contact" }
  | { screen: "institution" }
  | { screen: "institutionData" }
  | { screen: "admin" }
  /** Link del mail / WhatsApp para elegir una contraseña nueva. */
  | { screen: "recover"; token?: string }

/** Pasa un texto a slug de URL: "Arte y Manualidades" → "arte-y-manualidades". */
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

const simpleScreens: Record<string, Route> = {
  "": { screen: "home" },
  perfil: { screen: "profile" },
  "como-funciona": { screen: "how" },
  "sobre-astur": { screen: "about" },
  contacto: { screen: "contact" },
  institucion: { screen: "institution" },
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value.replace(/\+/g, " "))
  } catch {
    return value
  }
}

/** Lee un hash ("#/actividad/yoga") y devuelve la ruta, o null si no existe. */
export function parseHash(hash: string): Route | null {
  const raw = hash.replace(/^#\/?/, "")
  const [pathPart, queryPart = ""] = raw.split("?")
  const segments = pathPart
    .split("/")
    .filter(Boolean)
    .map((segment) => safeDecode(segment))

  if (segments.length === 0) return { screen: "home" }

  const [first, second] = segments
  if (segments.length === 1 && first in simpleScreens) {
    return simpleScreens[first]
  }

  if (first === "actividades" && segments.length === 1) {
    const params = new URLSearchParams(queryPart)
    const query = params.get("q")?.trim()
    // ?destacar=<slug>: la institución viene a ver cómo queda su actividad.
    const highlight = params.get("destacar")?.trim()
    return {
      screen: "allActivities",
      ...(query ? { query } : {}),
      ...(highlight ? { highlight } : {}),
    }
  }

  if (first === "admin" && segments.length === 1) return { screen: "admin" }
  if (first === "recuperar" && segments.length <= 2) {
    return second ? { screen: "recover", token: second } : { screen: "recover" }
  }

  if (first === "institucion" && second === "datos" && segments.length === 2) {
    return { screen: "institutionData" }
  }

  if (segments.length === 2 && second) {
    if (first === "categoria") return { screen: "activities", category: second }
    if (first === "actividad") return { screen: "detail", slug: second }
    if (first === "pago") return { screen: "payment", slug: second }
    if (first === "confirmacion") return { screen: "confirmation", slug: second }
  }

  return null
}

/** Arma el hash de una ruta. */
export function routeToHash(route: Route): string {
  switch (route.screen) {
    case "home":
      return "#/"
    case "allActivities": {
      const params = new URLSearchParams()
      if (route.query) params.set("q", route.query)
      if (route.highlight) params.set("destacar", route.highlight)
      const search = params.toString()
      return search ? `#/actividades?${search}` : "#/actividades"
    }
    case "activities":
      return `#/categoria/${encodeURIComponent(route.category)}`
    case "detail":
      return `#/actividad/${encodeURIComponent(route.slug)}`
    case "payment":
      return `#/pago/${encodeURIComponent(route.slug)}`
    case "confirmation":
      return `#/confirmacion/${encodeURIComponent(route.slug)}`
    case "profile":
      return "#/perfil"
    case "how":
      return "#/como-funciona"
    case "about":
      return "#/sobre-astur"
    case "contact":
      return "#/contacto"
    case "institution":
      return "#/institucion"
    case "institutionData":
      return "#/institucion/datos"
    case "admin":
      return "#/admin"
    case "recover":
      return route.token ? `#/recuperar/${route.token}` : "#/recuperar"
  }
}

/** Rutas de pantallas que no necesitan parámetros (las que usa el Header). */
export function simpleRoute(screen: Screen): Route | null {
  switch (screen) {
    case "home":
    case "profile":
    case "how":
    case "about":
    case "contact":
    case "institution":
    case "institutionData":
    case "admin":
      return { screen }
    case "allActivities":
      return { screen: "allActivities" }
    default:
      return null
  }
}

export function readCurrentRoute(): Route | null {
  if (typeof window === "undefined") return { screen: "home" }
  return parseHash(window.location.hash)
}

/** Cambia el hash sin agregar una entrada nueva al historial. */
export function replaceHash(hash: string) {
  const url = `${window.location.pathname}${window.location.search}${hash}`
  window.history.replaceState(window.history.state, "", url)
}
