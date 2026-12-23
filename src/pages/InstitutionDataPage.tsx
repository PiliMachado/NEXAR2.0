import { useEffect, useMemo, useState } from "react"
import DailyEnrollmentsChart, { type DayCount } from "@/components/institution/DailyEnrollmentsChart"
import { kindNames } from "@/components/institution/InstitutionActivityStrip"
import OccupancyMeter from "@/components/institution/OccupancyMeter"
import PeopleIcon from "@/components/institution/PeopleIcon"
import {
  clearDemoEnrollments,
  institutionActivitySlug,
  simulateDemoEnrollments,
} from "@/components/institution/institutionLinks"
import PublicBackButton from "@/components/PublicBackButton"
import {
  activityCapacity,
  enrollmentsFor,
  isSeatTaken,
  onEnrollmentsChange,
  type Capacity,
  type Enrollment,
} from "@/lib/enrollments"
import {
  institutionDisplayName,
  isApproved,
  loadInstitutionActivities,
  type InstitutionActivity,
} from "@/lib/institutionActivities"
import "@/styles/institution.css"
import "@/styles/institution-data.css"

type Row = {
  activity: InstitutionActivity
  capacity: Capacity
  list: Enrollment[]
  fromSeniors: number
  fromModerators: number
  fromDemo: number
}

const DAYS = 14

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function lastDays(rows: Row[]): DayCount[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days: DayCount[] = []
  const index = new Map<string, DayCount>()
  for (let offset = DAYS - 1; offset >= 0; offset -= 1) {
    const date = new Date(today)
    date.setDate(today.getDate() - offset)
    const day: DayCount = { date, seats: 0, inquiries: 0 }
    days.push(day)
    index.set(dayKey(date), day)
  }
  rows.forEach((row) =>
    row.list.forEach((item) => {
      const day = index.get(dayKey(new Date(item.date)))
      if (!day) return
      if (isSeatTaken(item)) day.seats += 1
      else if (item.kind === "consulta") day.inquiries += 1
    }),
  )
  return days
}

export default function InstitutionDataPage({
  institutionName,
  onViewActivity,
  onBack,
}: {
  institutionName: string
  onViewActivity?: (activitySlug: string) => void
  onBack?: () => void
}) {
  const [version, setVersion] = useState(0)
  const [demoMessage, setDemoMessage] = useState("")
  const displayName = institutionDisplayName(institutionName)

  useEffect(() => {
    const bump = () => setVersion((value) => value + 1)
    const stop = onEnrollmentsChange(bump)
    window.addEventListener("storage", bump)
    return () => {
      stop()
      window.removeEventListener("storage", bump)
    }
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [])

  const activities = useMemo(
    // Solo las publicadas (aprobadas por Astur) reciben inscripciones.
    () => loadInstitutionActivities(institutionName).filter(isApproved),
    // version: también se vuelven a leer si cambian en otra pestaña.
    [institutionName, version],
  )

  const rows: Row[] = useMemo(
    () =>
      activities
        .map((activity) => {
          const list = enrollmentsFor(activity.id)
          const seats = list.filter(isSeatTaken)
          return {
            activity,
            capacity: activityCapacity(activity),
            list,
            fromSeniors: seats.filter((item) => item.by === "senior").length,
            fromModerators: seats.filter((item) => item.by === "moderator").length,
            fromDemo: seats.filter((item) => item.by === "demo").length,
          }
        })
        .sort((a, b) => b.capacity.taken - a.capacity.taken),
    [activities, version],
  )

  const totals = useMemo(() => {
    const taken = rows.reduce((sum, row) => sum + row.capacity.taken, 0)
    const inquiries = rows.reduce((sum, row) => sum + row.capacity.inquiries, 0)
    const limited = rows.filter((row) => row.capacity.total !== null)
    const free = limited.reduce(
      (sum, row) => sum + Math.max(0, (row.capacity.total ?? 0) - row.capacity.taken),
      0,
    )
    const unlimited = rows.length - limited.length
    const top = rows[0] && rows[0].capacity.taken > 0 ? rows[0] : null
    const hasDemo = rows.some((row) => row.list.some((item) => item.by === "demo"))
    return { taken, inquiries, free, limited: limited.length, unlimited, top, hasDemo }
  }, [rows])

  const days = useMemo(() => lastDays(rows), [rows])
  const anyActivity = totals.taken + totals.inquiries > 0

  function view(activity: InstitutionActivity) {
    const slug = institutionActivitySlug(activity)
    if (onViewActivity) onViewActivity(slug)
    else window.location.hash = `#/actividades?destacar=${encodeURIComponent(slug)}`
  }

  function simulate() {
    const added = simulateDemoEnrollments(activities)
    setDemoMessage(`Se sumaron ${added} anotaciones y consultas de demo.`)
  }

  function clearDemo() {
    clearDemoEnrollments(activities.map((activity) => activity.id))
    setVersion((value) => value + 1)
    setDemoMessage("Se borraron los datos de demo.")
  }

  const demoTools = (
    <section className="inst-data-demo" aria-labelledby="inst-demo-title">
      <h2 id="inst-demo-title" className="inst-visually-hidden">
        Datos de prueba
      </h2>
      <p>
        <strong>Prototipo:</strong> como todavía no se anota gente real, podés simular
        inscripciones para ver cómo se llenan estos datos.
      </p>
      <div className="inst-data-demo-actions">
        <button type="button" className="inst-secondary-button" onClick={simulate}>
          Simular inscripciones (demo)
        </button>
        {totals.hasDemo && (
          <button type="button" className="inst-link-button" onClick={clearDemo}>
            Borrar datos de demo
          </button>
        )}
      </div>
      <p className="inst-data-demo-status" role="status">
        {demoMessage}
      </p>
    </section>
  )

  return (
    <main className="inst-page inst-data-page">
      {onBack && (
        <div className="inst-panel-top">
          <PublicBackButton onBack={onBack} />
        </div>
      )}

      <header className="inst-panel-heading">
        <div>
          <p className="public-eyebrow">
            <span />
            Datos de las actividades
          </p>
          <h1>¿Cuánta gente se anota?</h1>
          <p className="inst-panel-summary">
            Acá ves cuántas personas se anotan y consultan en las actividades de {displayName}.
            Se actualiza solo.
          </p>
        </div>
      </header>

      {activities.length === 0 ? (
        <section className="inst-empty" aria-labelledby="inst-data-empty">
          <div className="inst-empty-icon" aria-hidden="true">
            <img src="/assets/calendar-range.svg" alt="" />
          </div>
          <h2 id="inst-data-empty">Todavía no hay datos</h2>
          <p>
            Cuando cargues tu primera actividad, acá vas a ver cuántas personas se anotan y
            cuántas consultan.
          </p>
          <a className="inst-primary-button big" href="#/institucion">
            Ir a cargar una actividad
          </a>
        </section>
      ) : (
        <>
          <section className="inst-data-summary" aria-label="Resumen">
            <article className="inst-stat">
              <p className="inst-stat-label">
                <PeopleIcon /> Personas anotadas
              </p>
              <p className="inst-stat-value">{totals.taken}</p>
              <p className="inst-stat-note">en todas tus actividades</p>
            </article>
            <article className="inst-stat">
              <p className="inst-stat-label">Lugares disponibles</p>
              <p className="inst-stat-value">{totals.limited > 0 ? totals.free : "Sin límite"}</p>
              <p className="inst-stat-note">
                {totals.limited === 0
                  ? "tus actividades no tienen límite de lugares"
                  : totals.unlimited > 0
                    ? `más ${totals.unlimited} ${totals.unlimited === 1 ? "actividad" : "actividades"} sin límite`
                    : `en ${totals.limited} ${totals.limited === 1 ? "actividad" : "actividades"}`}
              </p>
            </article>
            <article className="inst-stat">
              <p className="inst-stat-label">Consultas</p>
              <p className="inst-stat-value">{totals.inquiries}</p>
              <p className="inst-stat-note">personas que preguntaron el precio</p>
            </article>
            <article className="inst-stat wide">
              <p className="inst-stat-label">Actividad con más gente</p>
              {totals.top ? (
                <>
                  <p className="inst-stat-name">{totals.top.activity.name}</p>
                  <p className="inst-stat-note">
                    {totals.top.capacity.taken}{" "}
                    {totals.top.capacity.taken === 1 ? "persona anotada" : "personas anotadas"}
                  </p>
                </>
              ) : (
                <p className="inst-stat-note">Todavía nadie se anotó.</p>
              )}
            </article>
          </section>

          <section className="inst-data-card" aria-labelledby="inst-chart-title">
            <h2 id="inst-chart-title" className="inst-data-title">
              Anotaciones por día
            </h2>
            <p className="inst-data-subtitle">Últimos 14 días</p>
            {anyActivity ? (
              <DailyEnrollmentsChart days={days} />
            ) : (
              <p className="inst-data-empty-text">
                Todavía nadie se anotó ni consultó. Cuando pase, lo vas a ver acá día por día.
              </p>
            )}
          </section>

          {demoTools}

          <section aria-labelledby="inst-per-activity">
            <h2 id="inst-per-activity" className="inst-list-title">
              Por actividad
            </h2>
            <ul className="inst-data-rows">
              {rows.map((row) => (
                <li key={row.activity.id} className="inst-data-row">
                  <div className="inst-data-row-info">
                    {row.activity.details.kind && (
                      <span className="inst-kind-tag">{kindNames[row.activity.details.kind]}</span>
                    )}
                    <h3>{row.activity.name}</h3>
                    <p className="inst-data-origin">
                      {row.capacity.taken === 0 ? (
                        "Todavía nadie se anotó."
                      ) : (
                        <>
                          <span>Personas mayores: {row.fromSeniors}</span>
                          <span>Moderadores: {row.fromModerators}</span>
                          {row.fromDemo > 0 && <span>Demo: {row.fromDemo}</span>}
                        </>
                      )}
                    </p>
                  </div>
                  <div className="inst-data-row-meter">
                    <OccupancyMeter capacity={row.capacity} />
                  </div>
                  <button
                    type="button"
                    className="inst-primary-button inst-data-row-action"
                    onClick={() => view(row.activity)}
                  >
                    Ver actividad
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  )
}
