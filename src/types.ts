export type Screen =
  | "home"
  | "allActivities"
  | "activities"
  | "profile"
  | "detail"
  | "how"
  | "about"
  | "contact"
  | "payment"
  | "confirmation"
  | "institution"
  | "institutionData"
  | "admin"
  | "recover"

export type Activity = {
  id: string
  category: string
  name: string
  place: string
  schedule: string
  cost: string
  institution: string
  image: string
}

export type MapView = {
  activities: Activity[]
  selectedId?: string
  title: string
  zone: string
}

export type CostFilter = "free" | "paid" | "consult"

export type CatalogFilters = {
  costs: CostFilter[]
  institutions: string[]
  days: string[]
  neighborhoods: string[]
}

/**
 * Persona mayor que acompaña un moderador. Un moderador puede acompañar a
 * varias; las preferencias sirven para recomendarle actividades.
 */
export type SeniorProfile = {
  id: string
  name: string
  /** Barrio de Montevideo o "Fuera de Montevideo". */
  neighborhood?: string
  /** A quién contactan las instituciones: al moderador o a la persona directamente. */
  contact: "moderator" | "direct"
  /** Celular de la persona (solo si el contacto es directo). */
  phone?: string
  preferredCategories: string[]
  preferredDays: string[]
  preferredTimes: string[]
}

export type RegistrationData = {
  type: "senior" | "moderator" | "institution"
  /** Persona que usa la cuenta: persona mayor, moderador o responsable. */
  fullName: string
  phone: string
  email: string
  /** Persona mayor: intereses opcionales (categorías). */
  interests?: string[]
  /** Moderador */
  relationship?: string
  seniorName?: string
  preferredCategories?: string[]
  preferredDays?: string[]
  preferredTimes?: string[]
  /** Moderador: la persona que acompaña (registro en 4 pasos). */
  senior?: SeniorProfile
  /** Institución */
  institutionName?: string
  nexarUser?: string
  /** Persona mayor y moderador: contraseña elegida (para volver a ingresar). */
  password?: string
  /** true si la institución ingresó con usuario y contraseña (no la creó recién). */
  isLogin?: boolean
}
