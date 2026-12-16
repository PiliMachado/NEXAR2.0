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
  /** Institución */
  institutionName?: string
  nexarUser?: string
  /** true si la institución ingresó con usuario y contraseña (no la creó recién). */
  isLogin?: boolean
}
