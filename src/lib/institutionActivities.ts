import { catalogActivities, type CatalogActivity } from "@/catalog"
import { monthNames, placeNeighborhoods } from "@/lib/activities"

// Actividades que cargan las instituciones desde su panel.
// Prototipo: se guardan en localStorage. Antes de aparecer en el sitio público
// Astur las verifica (status "pending" → "approved" | "rejected").

export const INSTITUTION_STORAGE_KEY = "nexar:actividades-institucion"

export const institutionCategories = [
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
] as const

export type ActivityKind = "single" | "course" | "ongoing"
export type Frequency = "weekly" | "monthly"
export type Modality = "presencial" | "virtual"
export type CostType = "free" | "paid" | "consult"
export type PaymentPeriod = "unique" | "monthly"
export type OutsideCity = "Punta del Este" | "Salto" | "Otra"
export type Platform = "Zoom" | "Meet" | "WhatsApp" | "Otra"

/** Horario de un encuentro: hora de inicio "HH:MM" y duración en minutos. */
export type TimeSlot = { start: string; duration: number }

/** Todo lo que se carga en el formulario (también sirve para volver a editar). */
export type InstitutionActivityForm = {
  name: string
  /** La primera es la categoría principal. */
  categories: string[]
  kind: ActivityKind | null
  /** Fechas en formato ISO "AAAA-MM-DD". */
  date: string | null
  startDate: string | null
  endDate: string | null
  /** Días de la semana: 0 = lunes … 6 = domingo. */
  days: number[]
  frequency: Frequency
  startTime: string | null
  duration: number
  perDaySchedule: boolean
  /** Horarios por día (clave: índice del día como texto). */
  daySlots: Record<string, TimeSlot>
  modality: Modality | null
  venue: string | null
  useCustomVenue: boolean
  customVenue: string
  neighborhood: string | null
  outside: boolean
  outsideCity: OutsideCity | null
  otherCity: string
  platform: Platform | null
  costType: CostType | null
  /** Solo dígitos, en pesos uruguayos. */
  amount: string
  paymentPeriod: PaymentPeriod
  /** "limited" con un número, "unlimited" = sin límite. */
  spotsMode: "limited" | "unlimited" | null
  spots: number
  image: string | null
  /** Punto en el mapa, si se encontró la dirección escrita. */
  lat?: number
  lon?: number
  /** Crédito de la foto si se buscó en internet o se creó con IA. */
  imageCredit?: string
  /** Fotos del lugar (data URL JPEG, hasta 4). Solo las ve Astur para verificar. */
  venuePhotos?: string[]
  /** Id del video del lugar guardado en IndexedDB (ver src/lib/verification.ts). */
  venueVideoId?: string | null
  /** Nombre del archivo de video, para mostrarlo. */
  venueVideoName?: string
  description: string
  /** Lo que la institución contó (audio transcripto o palabras sueltas) para redactar. */
  descriptionNotes: string
}

export type InstitutionActivityDetails = InstitutionActivityForm & {
  extraCategories: string[]
}

/** Estado de la verificación de Astur. */
export type VerificationStatus = "pending" | "approved" | "rejected"

/** Actividad cargada: el tipo del catálogo + los datos extendidos en `details`. */
export type InstitutionActivity = CatalogActivity & {
  details: InstitutionActivityDetails
  createdAt: string
  updatedAt: string
  /** Sin valor = actividad anterior a la verificación: se trata como aprobada. */
  status?: VerificationStatus
  /** Motivo cuando Astur no la aprueba. */
  reviewNote?: string
  /** Cuándo la revisó Astur (ISO). */
  reviewedAt?: string
  /** Cuándo se envió (o reenvió) a verificar (ISO). */
  submittedAt?: string
}

/** Estado de una actividad, con retrocompatibilidad (sin status = aprobada). */
export function activityStatus(activity: Pick<InstitutionActivity, "status">): VerificationStatus {
  return activity.status ?? "approved"
}

export function isApproved(activity: Pick<InstitutionActivity, "status">) {
  return activityStatus(activity) === "approved"
}

function sameList(a: readonly unknown[] = [], b: readonly unknown[] = []) {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

/**
 * ¿Cambió algo importante (nombre, fecha, lugar, foto o video)?
 * Si la actividad ya estaba aprobada, vuelve a verificación.
 */
export function hasImportantChanges(
  previous: InstitutionActivityForm,
  next: InstitutionActivityForm,
) {
  return (
    previous.name.trim() !== next.name.trim() ||
    previous.kind !== next.kind ||
    previous.date !== next.date ||
    previous.startDate !== next.startDate ||
    previous.endDate !== next.endDate ||
    !sameList([...previous.days].sort(), [...next.days].sort()) ||
    previous.startTime !== next.startTime ||
    previous.modality !== next.modality ||
    buildPlaceText(previous) !== buildPlaceText(next) ||
    previous.lat !== next.lat ||
    previous.lon !== next.lon ||
    previous.image !== next.image ||
    !sameList(previous.venuePhotos, next.venuePhotos) ||
    (previous.venueVideoId ?? null) !== (next.venueVideoId ?? null)
  )
}

/** Estado que queda al guardar: nueva, corregida o con cambios importantes → pendiente. */
export function nextStatus(existing: InstitutionActivity | undefined, form: InstitutionActivityForm) {
  if (!existing) return "pending" as const
  const status = activityStatus(existing)
  if (status !== "approved") return "pending" as const
  return hasImportantChanges(institutionActivityToForm(existing), form) ? ("pending" as const) : status
}

export const DESCRIPTION_MAX = 300

export function emptyInstitutionForm(): InstitutionActivityForm {
  return {
    name: "",
    categories: [],
    kind: null,
    date: null,
    startDate: null,
    endDate: null,
    days: [],
    frequency: "weekly",
    startTime: null,
    duration: 60,
    perDaySchedule: false,
    daySlots: {},
    modality: null,
    venue: null,
    useCustomVenue: false,
    customVenue: "",
    neighborhood: null,
    outside: false,
    outsideCity: null,
    otherCity: "",
    platform: null,
    costType: null,
    amount: "",
    paymentPeriod: "unique",
    spotsMode: null,
    spots: 20,
    image: null,
    venuePhotos: [],
    venueVideoId: null,
    description: "",
    descriptionNotes: "",
  }
}

// ---------------------------------------------------------------------------
// Textos: días, fechas, horarios y costo con el formato del catálogo
// ---------------------------------------------------------------------------

export const weekdayNames = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
]

export const weekdayPlurals = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábados",
  "domingos",
]

export const weekdayInitials = ["L", "M", "X", "J", "V", "S", "D"]

const shortMonths = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sept", "oct", "nov", "dic",
]

function capitalize(text: string) {
  return text.charAt(0).toLocaleUpperCase("es") + text.slice(1)
}

export function joinSpanish(items: string[]) {
  if (items.length <= 1) return items.join("")
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`
}

export function parseIsoDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number)
  return new Date(year, month - 1, day)
}

export function toIsoDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Día de la semana con lunes = 0. */
export function weekdayIndex(date: Date) {
  return (date.getDay() + 6) % 7
}

/** "sábado 14 de marzo" (con año si `withYear`). */
export function formatLongDate(iso: string, withYear = false) {
  const date = parseIsoDate(iso)
  const base = `${weekdayNames[weekdayIndex(date)]} ${date.getDate()} de ${
    monthNames[date.getMonth()]
  }`
  return withYear ? `${base} de ${date.getFullYear()}` : base
}

/** "14 de marzo de 2027", igual que las fechas de la ficha de detalle. */
export function formatCatalogDate(iso: string) {
  const date = parseIsoDate(iso)
  return `${date.getDate()} de ${monthNames[date.getMonth()]} de ${date.getFullYear()}`
}

export function formatShortDate(iso: string) {
  const date = parseIsoDate(iso)
  return `${date.getDate()} ${shortMonths[date.getMonth()]}`
}

/** "09:30" → "9:30" (como en el catálogo). */
export function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number)
  return `${hours}:${String(minutes).padStart(2, "0")}`
}

export function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

export function minutesToTime(total: number) {
  const clamped = Math.max(0, Math.min(23 * 60 + 45, total))
  const hours = Math.floor(clamped / 60)
  const minutes = clamped % 60
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

/** 90 → "1 h 30 min" */
export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  if (rest === 0) return `${hours} h`
  return `${hours} h ${rest} min`
}

/** "14:00 a 15:30 hs", o "14:00 hs" si no tiene hora de fin (duración 0). */
export function formatTimeRange(slot: TimeSlot) {
  if (!slot.duration || slot.duration <= 0) return `${formatTime(slot.start)} hs`
  // Si termina después de medianoche, se muestra la hora del día siguiente.
  const end = (timeToMinutes(slot.start) + slot.duration) % (24 * 60)
  return `${formatTime(slot.start)} a ${formatTime(minutesToTime(end))} hs`
}

/** "de 14:00 a 15:30 hs" o "a las 14:00 hs" si no tiene hora de fin. */
export function timePhrase(slot: TimeSlot) {
  return slot.duration > 0 ? `de ${formatTimeRange(slot)}` : `a las ${formatTimeRange(slot)}`
}

function sortedDays(days: number[]) {
  return [...new Set(days)].sort((a, b) => a - b)
}

/** Texto de los días: "Todos los martes", "De lunes a viernes", "El primer jueves de cada mes". */
export function daysLabel(days: number[], frequency: Frequency = "weekly") {
  const list = sortedDays(days)
  if (list.length === 0) return ""
  if (frequency === "monthly") {
    return `El primer ${joinSpanish(list.map((day) => weekdayNames[day]))} de cada mes`
  }
  if (list.length === 7) return "Todos los días"
  if (list.join(",") === "0,1,2,3,4") return "De lunes a viernes"
  return `Todos los ${joinSpanish(list.map((day) => weekdayPlurals[day]))}`
}

function slotForDay(form: InstitutionActivityForm, day: number): TimeSlot | null {
  if (form.perDaySchedule && form.daySlots[String(day)]) {
    return form.daySlots[String(day)]
  }
  return form.startTime ? { start: form.startTime, duration: form.duration } : null
}

/** Horario corto para la tarjeta, con el formato del catálogo. */
export function buildScheduleText(form: InstitutionActivityForm) {
  if (form.kind === "single") {
    if (!form.date) return ""
    const day = capitalize(formatLongDate(form.date))
    return form.startTime ? `${day} · ${formatTime(form.startTime)} hs` : day
  }

  const days = sortedDays(form.days)
  if (days.length === 0) return ""
  const label = daysLabel(days, form.frequency)
  const slots = days.map((day) => slotForDay(form, day))
  const starts = [...new Set(slots.map((slot) => slot?.start ?? ""))].filter(Boolean)

  if (starts.length === 0) return label
  if (form.perDaySchedule && starts.length > 1 && form.frequency === "weekly") {
    // "Todos los lunes 15:00 y miércoles 13:45 hs"
    const parts = days.map((day, index) => {
      const slot = slots[index]
      return `${weekdayPlurals[day]}${slot ? ` ${formatTime(slot.start)}` : ""}`
    })
    return `Todos los ${joinSpanish(parts)} hs`
  }
  return `${label} · ${starts.map(formatTime).join(" y ")} hs`
}

/** Horario largo, con duración y horarios por día (para el resumen y la ficha). */
export function buildScheduleDetail(form: InstitutionActivityForm) {
  if (form.kind === "single") {
    if (!form.date || !form.startTime) return buildScheduleText(form)
    return `${capitalize(formatLongDate(form.date))}, ${timePhrase({
      start: form.startTime,
      duration: form.duration,
    })}`
  }
  const days = sortedDays(form.days)
  if (days.length === 0) return ""
  if (form.perDaySchedule) {
    const parts = days.map((day) => {
      const slot = slotForDay(form, day)
      return `${capitalize(weekdayPlurals[day])}: ${slot ? formatTimeRange(slot) : "sin horario"}`
    })
    return `${daysLabel(days, form.frequency)}. ${parts.join(" · ")}`
  }
  if (!form.startTime) return daysLabel(days, form.frequency)
  return `${daysLabel(days, form.frequency)}, ${timePhrase({
    start: form.startTime,
    duration: form.duration,
  })}`
}

/** "14 de marzo de 2027 / 30 de junio de 2027", como la ficha de detalle. */
export function buildDateRangeText(form: InstitutionActivityForm) {
  if (form.kind === "single" && form.date) {
    const date = formatCatalogDate(form.date)
    return `${date} / ${date}`
  }
  if (form.kind === "course" && form.startDate && form.endDate) {
    return `${formatCatalogDate(form.startDate)} / ${formatCatalogDate(form.endDate)}`
  }
  if (form.kind === "ongoing") {
    return form.startDate
      ? `Desde el ${formatCatalogDate(form.startDate)} · Todo el año`
      : "Todo el año"
  }
  return ""
}

/** 1500 → "1.500" */
export function formatAmount(amount: string | number) {
  const digits = String(amount).replace(/\D/g, "").replace(/^0+(?=\d)/, "")
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
}

/** "Gratis" · "Consultar $" · "$1.500" · "$1.500 / mes" */
export function buildCostText(form: InstitutionActivityForm) {
  if (form.costType === "free") return "Gratis"
  if (form.costType === "consult") return "Consultar $"
  if (form.costType === "paid") {
    const amount = formatAmount(form.amount)
    if (!amount) return ""
    return form.paymentPeriod === "monthly" ? `$${amount} / mes` : `$${amount}`
  }
  return ""
}

export const virtualPlaces: Record<Platform, string> = {
  Zoom: "Zoom (Virtual)",
  Meet: "Meet (Virtual)",
  WhatsApp: "WhatsApp / Virtual",
  Otra: "Virtual",
}

/** Sedes conocidas fuera de Montevideo. */
const outsideVenues: Record<string, OutsideCity> = {
  "Campus Punta del Este": "Punta del Este",
  "Campus Salto": "Salto",
}

export function knownVenueLocation(venue: string) {
  if (outsideVenues[venue]) return { outside: true, city: outsideVenues[venue] }
  if (placeNeighborhoods[venue]) {
    return { outside: false, neighborhood: placeNeighborhoods[venue] }
  }
  return null
}

export function cityLabel(form: InstitutionActivityForm) {
  if (!form.outside) return ""
  if (form.outsideCity === "Otra") return form.otherCity.trim()
  return form.outsideCity ?? ""
}

/** Lugar que se muestra en la tarjeta. */
export function buildPlaceText(form: InstitutionActivityForm) {
  if (form.modality === "virtual") {
    return form.platform ? virtualPlaces[form.platform] : "Virtual"
  }
  if (form.modality !== "presencial") return ""
  const custom = form.useCustomVenue ? form.customVenue.trim() : ""
  if (!form.useCustomVenue && form.venue) return form.venue
  if (!custom) return ""
  const area = form.outside ? cityLabel(form) : form.neighborhood ?? ""
  return area ? `${custom}, ${area}` : custom
}

// ---------------------------------------------------------------------------
// Conversión al tipo del catálogo
// ---------------------------------------------------------------------------

export function createInstitutionActivityId() {
  return `inst-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

/** Convierte lo cargado en el formulario a una actividad lista para guardar. */
export function formToInstitutionActivity(
  form: InstitutionActivityForm,
  institutionName: string,
  existing?: InstitutionActivity,
): InstitutionActivity {
  const now = new Date().toISOString()
  const [category = "", ...extraCategories] = form.categories
  const status = nextStatus(existing, form)
  const keepsReview = existing && status === activityStatus(existing)
  return {
    id: existing?.id ?? createInstitutionActivityId(),
    category,
    name: form.name.trim(),
    place: buildPlaceText(form),
    schedule: buildScheduleText(form),
    cost: buildCostText(form),
    institution: institutionName,
    image: form.image ?? "",
    details: {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      extraCategories,
    },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    status,
    reviewNote: keepsReview ? existing.reviewNote : undefined,
    reviewedAt: keepsReview ? existing.reviewedAt : undefined,
    submittedAt: keepsReview ? existing.submittedAt : now,
  }
}

/** Datos del formulario a partir de una actividad guardada (para editarla). */
export function institutionActivityToForm(activity: InstitutionActivity): InstitutionActivityForm {
  const { extraCategories: _extra, ...form } = activity.details
  return { ...emptyInstitutionForm(), ...form }
}

export function toCatalogActivity(activity: InstitutionActivity): CatalogActivity {
  return {
    id: activity.id,
    category: activity.category,
    name: activity.name,
    place: activity.place,
    schedule: activity.schedule,
    cost: activity.cost,
    institution: activity.institution,
    image: activity.image,
    extraCategories: activity.details.extraCategories?.length
      ? activity.details.extraCategories
      : undefined,
  }
}

// ---------------------------------------------------------------------------
// Instituciones y sedes
// ---------------------------------------------------------------------------

/** "UNI 3 · Verificada" → "UNI 3" */
export function institutionDisplayName(name: string) {
  return name.replace(/\s*·\s*Verificada\s*$/i, "").trim()
}

function sameInstitution(a: string, b: string) {
  const normalize = (value: string) =>
    institutionDisplayName(value).toLocaleLowerCase("es").trim()
  return normalize(a) === normalize(b)
}

/** Sedes que la institución ya usó (catálogo + actividades cargadas), sin las virtuales. */
export function institutionVenues(institutionName: string) {
  const venues = new Set<string>()
  const add = (place: string) => {
    if (/virtual/i.test(place) || place.includes("/")) return
    venues.add(place)
  }
  catalogActivities
    .filter((activity) => sameInstitution(activity.institution, institutionName))
    .forEach((activity) => add(activity.place))
  loadInstitutionActivities(institutionName).forEach((activity) => {
    const { details } = activity
    if (details.modality !== "presencial") return
    if (details.useCustomVenue && details.customVenue.trim()) add(details.customVenue.trim())
    else if (details.venue) add(details.venue)
  })
  return [...venues]
}

// ---------------------------------------------------------------------------
// localStorage
// ---------------------------------------------------------------------------

function isStoredActivity(value: unknown): value is InstitutionActivity {
  if (!value || typeof value !== "object") return false
  const item = value as Partial<InstitutionActivity>
  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.schedule === "string" &&
    typeof item.details === "object" &&
    item.details !== null
  )
}

function readAll(): InstitutionActivity[] {
  try {
    const raw = window.localStorage.getItem(INSTITUTION_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(isStoredActivity) : []
  } catch {
    return []
  }
}

function writeAll(activities: InstitutionActivity[]) {
  try {
    window.localStorage.setItem(INSTITUTION_STORAGE_KEY, JSON.stringify(activities))
    return true
  } catch {
    return false
  }
}

/** Todas las actividades cargadas, o solo las de una institución. Más nuevas primero. */
export function loadInstitutionActivities(institutionName?: string): InstitutionActivity[] {
  const all = readAll()
  const list = institutionName
    ? all.filter((activity) => sameInstitution(activity.institution, institutionName))
    : all
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Crea o actualiza (por id). Devuelve false si no se pudo guardar (p. ej. sin espacio). */
export function saveInstitutionActivity(activity: InstitutionActivity): boolean {
  const all = readAll()
  const index = all.findIndex((item) => item.id === activity.id)
  if (index >= 0) all[index] = activity
  else all.push(activity)
  return writeAll(all)
}

export function deleteInstitutionActivity(id: string): boolean {
  return writeAll(readAll().filter((activity) => activity.id !== id))
}

export function findInstitutionActivity(id: string) {
  return readAll().find((activity) => activity.id === id)
}

/** Actividades aprobadas por Astur, con el tipo del catálogo general (las que ve el sitio). */
export function institutionCatalogActivities(): CatalogActivity[] {
  return loadInstitutionActivities().filter(isApproved).map(toCatalogActivity)
}

export function institutionActivityDescription(id: string): string | undefined {
  const description = findInstitutionActivity(id)?.details.description.trim()
  return description || undefined
}

/** Datos extra para armar la ficha de detalle de una actividad cargada. */
export function institutionActivityExtra(id: string) {
  const activity = findInstitutionActivity(id)
  if (!activity) return undefined
  const { details } = activity
  return {
    description: details.description.trim() || undefined,
    scheduleDetail: buildScheduleDetail(details),
    dateRange: buildDateRangeText(details),
    modality: details.modality,
    neighborhood:
      details.modality === "presencial" && !details.outside
        ? details.neighborhood ?? undefined
        : undefined,
    isMontevideo: details.modality === "presencial" && !details.outside,
    days: details.kind === "single" && details.date
      ? [weekdayNames[weekdayIndex(parseIsoDate(details.date))]]
      : sortedDays(details.days).map((day) => weekdayNames[day]),
    spots: details.spotsMode === "limited" ? details.spots : null,
    extraCategories: details.extraCategories,
    paymentPeriod: details.costType === "paid" ? details.paymentPeriod : undefined,
    photoCredit: details.imageCredit || undefined,
    coordinates:
      details.modality === "presencial" && details.lat != null && details.lon != null
        ? ([details.lat, details.lon] as [number, number])
        : undefined,
  }
}
