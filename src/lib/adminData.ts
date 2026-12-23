/**
 * Datos para el panel de Astur: cuentas creadas e inscriptos (con racha).
 * Se arman con lo mismo que usa el sitio (cuentas, inscripciones y
 * asistencias), que se comparte entre dispositivos con Firebase.
 */
import { activitiesOfPerson, enrollmentPersonKey, findActivityById, streakFor } from "@/lib/community"
import { loadEnrollments, type Enrollment, type EnrollmentKind } from "@/lib/enrollments"
import { institutionDisplayName, loadInstitutionActivities } from "@/lib/institutionActivities"
import { loadInstitutions, registeredAccounts, seniorPersonId } from "@/lib/storage"

export type AdminAccountRow = {
  id: string
  type: "senior" | "moderator" | "institution"
  name: string
  email: string
  phone: string
  /** ISO, o undefined si la cuenta es de antes de que se guardara la fecha. */
  createdAt?: string
  /** Moderador: personas que acompaña. Institución: nombre y usuario. */
  detail: string[]
}

export function adminAccounts(): AdminAccountRow[] {
  const people: AdminAccountRow[] = registeredAccounts().map((account) => ({
    id: `persona:${account.email}`,
    type: account.type === "moderator" ? "moderator" : "senior",
    name: account.name,
    email: account.email,
    phone: account.phone,
    createdAt: account.createdAt,
    detail:
      account.type === "moderator"
        ? [
            `Acompaña a: ${(account.seniors ?? []).map((senior) => senior.name).join(", ") || "—"}`,
            ...(account.relationship ? [`Vínculo: ${account.relationship}`] : []),
          ]
        : [],
  }))
  const institutions: AdminAccountRow[] = loadInstitutions().map((institution) => {
    const loaded = loadInstitutionActivities(institution.institutionName).length
    return {
      id: `institucion:${institution.nexarUser}`,
      type: "institution",
      name: institution.institutionName,
      email: institution.email,
      phone: institution.phone,
      createdAt: institution.createdAt,
      detail: [
        `Responsable: ${institution.responsibleName}`,
        `Usuario: ${institution.nexarUser}`,
        `${loaded} ${loaded === 1 ? "actividad cargada" : "actividades cargadas"}`,
      ],
    }
  })
  return [...people, ...institutions].sort((a, b) =>
    (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
  )
}

export type AdminEnrolleeActivity = {
  id: string
  name: string
  institution: string
  kind: EnrollmentKind
  date: string
  attended: number
  missed: number
}

export type AdminEnrollee = {
  key: string
  name: string
  /** "Persona mayor" o "Acompañada por Ana (moderadora)". */
  role: string
  contact: string
  activities: AdminEnrolleeActivity[]
  streak: number
  bestStreak: number
  totalAttended: number
  lastDate: string
}

/** Quién es cada clave de persona: nombre, rol y contacto. */
function personDirectory() {
  const directory = new Map<string, { name: string; role: string; contact: string }>()
  for (const account of registeredAccounts()) {
    if (account.type === "senior") {
      directory.set(`persona:${seniorPersonId(account.email)}`, {
        name: account.name,
        role: "Persona mayor",
        contact: [account.email, account.phone].filter(Boolean).join(" · "),
      })
    } else if (account.type === "moderator") {
      for (const senior of account.seniors ?? []) {
        directory.set(`persona:${senior.id}`, {
          name: senior.name,
          role: `Acompañada por ${account.name}`,
          contact:
            senior.contact === "direct" && senior.phone
              ? senior.phone
              : [account.email, account.phone].filter(Boolean).join(" · "),
        })
      }
    }
  }
  return directory
}

export function adminEnrollees(): AdminEnrollee[] {
  const directory = personDirectory()
  const groups = new Map<string, Enrollment[]>()
  for (const item of loadEnrollments()) {
    if (item.by === "demo") continue
    const key = enrollmentPersonKey(item)
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  const result: AdminEnrollee[] = []
  for (const [key, items] of groups) {
    const known = directory.get(key)
    const progress = new Map(activitiesOfPerson(key).map((item) => [item.activity.id, item]))
    // Una fila por actividad (la inscripción más reciente de cada una).
    const byActivity = new Map<string, Enrollment>()
    for (const item of items) {
      const current = byActivity.get(item.activityId)
      if (!current || item.date > current.date) byActivity.set(item.activityId, item)
    }
    const activities = [...byActivity.values()]
      .map((item) => {
        const activity = findActivityById(item.activityId)
        const stats = progress.get(item.activityId)
        return {
          id: item.activityId,
          name: activity?.name ?? "Actividad que ya no está",
          institution: activity ? institutionDisplayName(activity.institution) : "—",
          kind: item.kind,
          date: item.date,
          attended: stats?.attended ?? 0,
          missed: stats?.missed ?? 0,
        }
      })
      .sort((a, b) => b.date.localeCompare(a.date))
    const streak = streakFor(key)
    result.push({
      key,
      name: known?.name ?? items.find((item) => item.seniorName)?.seniorName ?? "Persona sin nombre registrado",
      role: known?.role ?? (items[0].by === "moderator" ? "Anotada por un moderador" : "Persona mayor"),
      contact: known?.contact ?? "—",
      activities,
      streak: streak.current,
      bestStreak: streak.best,
      totalAttended: streak.totalAttended,
      lastDate: activities[0]?.date ?? "",
    })
  }
  return result.sort((a, b) => b.lastDate.localeCompare(a.lastDate))
}

export const enrollmentKindLabel: Record<EnrollmentKind, string> = {
  inscripcion: "Anotada",
  pago: "Pagó",
  consulta: "Consultó el precio",
}
