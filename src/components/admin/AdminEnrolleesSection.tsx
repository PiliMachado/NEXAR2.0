import { useMemo, useState } from "react"
import { adminEnrollees, enrollmentKindLabel } from "@/lib/adminData"
import { downloadCsv, formatAdminDate, matches } from "@/components/admin/adminCsv"

/** Quiénes están inscriptos, en qué actividades y su racha. */
export default function AdminEnrolleesSection({ version }: { version: number }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const people = useMemo(() => adminEnrollees(), [version])
  const [query, setQuery] = useState("")
  const visible = people.filter((person) =>
    matches(
      query,
      person.name,
      person.role,
      person.contact,
      ...person.activities.flatMap((item) => [item.name, item.institution]),
    ),
  )
  const totalActivities = people.reduce((sum, person) => sum + person.activities.length, 0)
  const withStreak = people.filter((person) => person.streak > 0).length

  function exportList() {
    downloadCsv("nexar-inscriptos.csv", [
      ["Persona", "Quién es", "Contacto", "Actividad", "Institución", "Estado", "Fecha", "Asistencias", "Faltas", "Racha (semanas)", "Mejor racha"],
      ...visible.flatMap((person) =>
        person.activities.map((item) => [
          person.name,
          person.role,
          person.contact,
          item.name,
          item.institution,
          enrollmentKindLabel[item.kind],
          formatAdminDate(item.date),
          String(item.attended),
          String(item.missed),
          String(person.streak),
          String(person.bestStreak),
        ]),
      ),
    ])
  }

  return (
    <section className="admin-section" aria-labelledby="admin-enrollees-title">
      <div className="admin-section-head">
        <div>
          <h2 id="admin-enrollees-title">Inscriptos</h2>
          <p className="admin-muted">
            Las personas anotadas, en qué actividades están, su asistencia y su racha.
          </p>
        </div>
        <button
          type="button"
          className="inst-secondary-button"
          onClick={exportList}
          disabled={visible.length === 0}
        >
          Descargar lista (Excel)
        </button>
      </div>

      <dl className="admin-stats">
        <div>
          <dt>Personas inscriptas</dt>
          <dd>{people.length}</dd>
        </div>
        <div>
          <dt>Inscripciones</dt>
          <dd>{totalActivities}</dd>
        </div>
        <div>
          <dt>Con racha activa</dt>
          <dd>🔥 {withStreak}</dd>
        </div>
      </dl>

      <div className="admin-toolbar">
        <label className="admin-search">
          <span>Buscar</span>
          <input
            className="inst-input"
            type="search"
            value={query}
            placeholder="Persona, actividad o institución"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="inst-empty small admin-empty">
          <p>{people.length === 0 ? "Todavía no hay personas inscriptas." : "No hay inscriptos que coincidan."}</p>
        </div>
      ) : (
        <ul className="admin-people">
          {visible.map((person) => (
            <li key={person.key} className="admin-person">
              <div className="admin-person-head">
                <div>
                  <strong>{person.name}</strong>
                  <span className="admin-muted">{person.role}</span>
                  <span className="admin-muted">{person.contact}</span>
                </div>
                <div
                  className={person.streak > 0 ? "admin-streak on" : "admin-streak"}
                  aria-label={`Racha: ${person.streak} ${person.streak === 1 ? "semana" : "semanas"} seguidas. Mejor racha: ${person.bestStreak}. Asistencias: ${person.totalAttended}.`}
                >
                  <span aria-hidden="true">🔥 {person.streak}</span>
                  <small aria-hidden="true">
                    {person.streak === 1 ? "semana seguida" : "semanas seguidas"} · mejor {person.bestStreak} ·{" "}
                    {person.totalAttended} {person.totalAttended === 1 ? "asistencia" : "asistencias"}
                  </small>
                </div>
              </div>
              <ul className="admin-person-activities">
                {person.activities.map((item) => (
                  <li key={item.id}>
                    <div>
                      <strong>{item.name}</strong>
                      <span className="admin-muted">{item.institution}</span>
                    </div>
                    <span className={`admin-kind ${item.kind}`}>{enrollmentKindLabel[item.kind]}</span>
                    <span className="admin-muted">{formatAdminDate(item.date)}</span>
                    <span>
                      {item.attended} {item.attended === 1 ? "asistencia" : "asistencias"} · {item.missed}{" "}
                      {item.missed === 1 ? "falta" : "faltas"}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
