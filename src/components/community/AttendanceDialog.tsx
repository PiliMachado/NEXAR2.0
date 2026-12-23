import { useState } from "react"
import { type CatalogActivity } from "@/catalog"
import {
  attendanceForClass,
  enrolledPeople,
  fromDayKey,
  markAttendance,
  toDayKey,
  type AttendanceStatus,
} from "@/lib/community"
import { initialsOf } from "@/lib/storage"
import { loadEnrollments } from "@/lib/enrollments"
import {
  findInstitutionActivity,
  formatLongDate,
  institutionActivityToForm,
} from "@/lib/institutionActivities"
import useDialog from "@/lib/useDialog"
import useCommunityVersion from "@/components/community/useCommunityVersion"
import "@/styles/community.css"

/** Días de la semana (0 = domingo) que aparecen en un horario como "Mar y jue · 10:00 hs". */
function scheduleWeekdays(schedule: string) {
  const text = schedule.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  const tokens: Array<[RegExp, number]> = [
    [/\bdom/, 0],
    [/\blun/, 1],
    [/\bmar(?!zo)/, 2],
    [/\bmie/, 3],
    [/\bjue/, 4],
    [/\bvie/, 5],
    [/\bsab/, 6],
  ]
  const days = new Set(tokens.filter(([pattern]) => pattern.test(text)).map(([, day]) => day))
  // "Lunes a viernes": se completa el rango.
  const range = text.match(/\b(lun|mar|mie|jue|vie|sab|dom)\w*\s+a\s+(lun|mar|mie|jue|vie|sab|dom)/)
  if (range) {
    const order = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"]
    const from = order.indexOf(range[1])
    const to = order.indexOf(range[2])
    for (let day = from; day !== (to + 1) % 7; day = (day + 1) % 7) days.add(day)
  }
  return days
}

/**
 * Cuándo puede haber habido clase: fechas y días de la actividad cargada
 * (si es de una institución), y nunca antes de la primera inscripción.
 */
function classWindow(activity: CatalogActivity) {
  const today = toDayKey(new Date())
  let first: string | null = null
  let last = today
  let weekdays = scheduleWeekdays(activity.schedule)
  const loaded = findInstitutionActivity(activity.id)
  if (loaded) {
    const form = institutionActivityToForm(loaded)
    if (form.kind === "single" && form.date) {
      first = form.date
      if (form.date < last) last = form.date
      weekdays = new Set()
    } else {
      if (form.startDate) first = form.startDate
      if (form.kind === "course" && form.endDate && form.endDate < last) last = form.endDate
      // En el formulario 0 = lunes; en Date 0 = domingo.
      if (form.days.length) weekdays = new Set(form.days.map((day) => (day + 1) % 7))
    }
  }
  const seats = loadEnrollments()
    .filter((item) => item.activityId === activity.id && item.kind !== "consulta")
    .map((item) => toDayKey(new Date(item.date)))
    .sort()
  if (seats[0] && (!first || seats[0] > first)) first = seats[0]
  return { first, last, weekdays, startsLater: Boolean(first && first > today) }
}

/** Últimas clases según el horario, dentro de las fechas de la actividad. */
function recentClassDays(span: ReturnType<typeof classWindow>, amount = 6) {
  const result: string[] = []
  if (span.startsLater) return result
  const cursor = fromDayKey(span.last)
  for (let step = 0; step < 70 && result.length < amount; step += 1) {
    const key = toDayKey(cursor)
    if (span.first && key < span.first) break
    if (span.weekdays.size === 0 || span.weekdays.has(cursor.getDay())) result.push(key)
    cursor.setDate(cursor.getDate() - 1)
  }
  return result
}

function dayLabel(day: string) {
  const today = toDayKey(new Date())
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  if (day === today) return "Hoy"
  if (day === toDayKey(yesterday)) return "Ayer"
  return fromDayKey(day).toLocaleDateString("es-UY", { weekday: "short", day: "numeric", month: "short" })
}

/** La institución marca asistencia o falta por clase. */
export default function AttendanceDialog({ activity, onClose }: { activity: CatalogActivity; onClose: () => void }) {
  useCommunityVersion()
  const dialogRef = useDialog<HTMLDivElement>(onClose)
  const span = classWindow(activity)
  const suggested = recentClassDays(span)
  const [day, setDay] = useState(suggested[0] ?? span.last)
  const days = suggested.includes(day) ? suggested : [day, ...suggested]
  const people = enrolledPeople(activity.id)
  const realCount = people.filter((person) => !person.demo).length
  const demoCount = people.length - realCount
  const marks = attendanceForClass(activity.id, day)
  const attended = people.filter((person) => marks.get(person.key) === "asistio").length
  const missed = people.filter((person) => marks.get(person.key) === "falto").length
  const today = span.last

  function toggle(person: (typeof people)[number], status: AttendanceStatus) {
    markAttendance(activity.id, day, person, marks.get(person.key) === status ? null : status)
  }

  return (
    <div
      className="registration-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="registration-modal community-attendance"
        role="dialog"
        aria-modal="true"
        aria-labelledby="community-attendance-title"
      >
        <button className="registration-close" onClick={onClose} aria-label="Cerrar asistencia">
          ×
        </button>
        <div className="community-attendance-heading">
          <small>ASISTENCIA</small>
          <h2 id="community-attendance-title">{activity.name}</h2>
          <p>{activity.schedule} · {activity.place}</p>
        </div>

        {span.startsLater && span.first ? (
          <p className="community-muted">
            Todavía no hubo clases para marcar. La primera es el {formatLongDate(span.first)}.
          </p>
        ) : (
        <>
        <fieldset className="community-attendance-days">
          <legend>¿De qué clase?</legend>
          <div className="community-chip-row">
            {days.map((item) => (
              <button
                key={item}
                type="button"
                className={item === day ? "selected" : ""}
                aria-pressed={item === day}
                onClick={() => setDay(item)}
              >
                {dayLabel(item)}
              </button>
            ))}
          </div>
          <label className="community-date-field">
            Otra fecha
            <input
              type="date"
              value={day}
              min={span.first ?? undefined}
              max={today}
              onChange={(event) => {
                const value = event.target.value
                if (value && value <= today && (!span.first || value >= span.first)) setDay(value)
              }}
            />
          </label>
        </fieldset>

        <p className="community-attendance-summary" aria-live="polite">
          {realCount === 1 ? "1 persona anotada" : `${realCount} personas anotadas`}
          {demoCount > 0 && ` (y ${demoCount} de ejemplo)`} · {attended}{" "}
          {attended === 1 ? "asistió" : "asistieron"} · {missed} {missed === 1 ? "faltó" : "faltaron"}
        </p>

        {people.length === 0 ? (
          <p className="community-muted">Todavía no hay personas anotadas a esta actividad.</p>
        ) : (
          <ul className="community-attendance-list">
            {people.map((person) => {
              const status = marks.get(person.key)
              return (
                <li key={person.key}>
                  <span className="community-avatar" aria-hidden="true">
                    {initialsOf(person.name)}
                  </span>
                  <div className="community-attendance-person">
                    <strong>{person.name}</strong>
                    {person.demo && <span>Ejemplo de la demo</span>}
                  </div>
                  <div className="community-attendance-actions" role="group" aria-label={`Asistencia de ${person.name}`}>
                    <button
                      type="button"
                      className={status === "asistio" ? "present selected" : "present"}
                      aria-pressed={status === "asistio"}
                      onClick={() => toggle(person, "asistio")}
                    >
                      {status === "asistio" ? "Asistió ✓" : "Asistió"}
                    </button>
                    <button
                      type="button"
                      className={status === "falto" ? "absent selected" : "absent"}
                      aria-pressed={status === "falto"}
                      onClick={() => toggle(person, "falto")}
                    >
                      {status === "falto" ? "Faltó ✓" : "Faltó"}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        </>
        )}

        {!span.startsLater && (
          <p className="community-muted">Se guarda al tocar. Tocá de nuevo para desmarcar.</p>
        )}
        <button className="registration-submit" onClick={onClose}>
          Listo
        </button>
      </div>
    </div>
  )
}
