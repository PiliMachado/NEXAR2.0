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
  fullName: string
  phone: string
  email: string
}
