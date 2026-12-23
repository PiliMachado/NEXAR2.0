import {
  activitiesOfPerson,
  currentPerson,
  fromDayKey,
  isUnderReview,
  streakFor,
  type ActivityProgress,
} from "@/lib/community"
import { type StoredAccount, firstName } from "@/lib/storage"
import { type Activity } from "@/types"
import useCommunityVersion from "@/components/community/useCommunityVersion"
import "@/styles/community.css"

const statusLabels: Record<ActivityProgress["status"], string> = {
  proxima: "Próxima",
  asistio: "Asististe ✓",
  falto: "Faltaste",
}

function classDate(day: string) {
  return fromDayKey(day).toLocaleDateString("es-UY", { weekday: "long", day: "numeric", month: "long" })
}

function StreakCard({ personKey, isModerator, name }: { personKey: string; isModerator: boolean; name: string }) {
  const streak = streakFor(personKey)
  const flames = Math.min(streak.current, 8)
  const message =
    streak.current > 0
      ? streak.attendedThisWeek
        ? "¡Seguí así!"
        : "Volvé esta semana para no cortar la racha."
      : streak.best > 0
        ? "La racha se cortó. ¡Volvé esta semana para empezar una nueva!"
        : isModerator
          ? `Cuando la institución marque que ${name} asistió, se enciende el primer fueguito.`
          : "Cuando la institución marque que asististe, se enciende tu primer fueguito."

  return (
    <section className="community-streak" aria-labelledby="community-streak-title">
      <div className="community-streak-flames" aria-hidden="true">
        {flames > 0 ? (
          Array.from({ length: flames }, (_, index) => <span key={index}>🔥</span>)
        ) : (
          <span className="off">🔥</span>
        )}
      </div>
      <div className="community-streak-text">
        <h2 id="community-streak-title">
          <span aria-hidden="true">🔥 </span>×{streak.current}
          <span className="community-sr"> fueguitos</span>
        </h2>
        <p className="community-streak-weeks">
          {streak.current === 1 ? "1 semana seguida" : `${streak.current} semanas seguidas`}
        </p>
        <p className="community-streak-message">{message}</p>
        <dl className="community-streak-stats">
          <div>
            <dt>Récord</dt>
            <dd>{streak.best === 1 ? "1 semana" : `${streak.best} semanas`}</dd>
          </div>
          <div>
            <dt>Clases con asistencia</dt>
            <dd>{streak.totalAttended}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

/** Pestaña "Actividades realizadas" + racha 🔥 por semanas. */
export default function ProfileActivitiesTab({
  account,
  onOpenActivity,
}: {
  account: StoredAccount
  onOpenActivity: (activity: Activity) => void
}) {
  useCommunityVersion()
  const person = currentPerson(account)
  if (!person) {
    return (
      <div className="empty-state">
        <h3>Actividades realizadas</h3>
        <p>Esta sección es para las personas mayores y sus moderadores.</p>
      </div>
    )
  }
  const isModerator = account.type === "moderator"
  const name = firstName(person.name)
  const items = activitiesOfPerson(person.key)

  return (
    <div className="community-tab">
      <StreakCard personKey={person.key} isModerator={isModerator} name={name} />

      {items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <span className="community-empty-emoji">🌱</span>
          </div>
          <h3>{isModerator ? `${name} todavía no tiene actividades` : "Todavía no tenés actividades"}</h3>
          <p>
            {isModerator
              ? `Cuando anotes a ${name} a una actividad, aparece acá con su asistencia.`
              : "Cuando te anotes o pagues una actividad, aparece acá. La institución marca si asististe y así sumás fueguitos."}
          </p>
          <button
            onClick={() => {
              window.location.hash = "#/actividades"
            }}
          >
            Buscar actividades
          </button>
        </div>
      ) : (
        <section className="profile-panel-card">
          <div className="profile-panel-heading community-panel-heading">
            <div>
              <h2>Actividades realizadas</h2>
              <p>
                {isModerator
                  ? `Las actividades de ${name} y lo que marcó la institución.`
                  : "Tus actividades y lo que marcó la institución en cada clase."}
              </p>
            </div>
            <span>{items.length}</span>
          </div>
          <ul className="community-activity-list">
            {items.map((item) => (
              <li key={item.activity.id}>
                <button
                  onClick={() => {
                    if (!isUnderReview(item.activity.id)) onOpenActivity(item.activity)
                  }}
                  aria-disabled={isUnderReview(item.activity.id) || undefined}
                >
                  <img src={item.activity.image} alt="" referrerPolicy="no-referrer" />
                  <span className="community-activity-text">
                    <small>{item.activity.category}</small>
                    <strong>{item.activity.name}</strong>
                    <span>{item.activity.schedule}</span>
                    {item.lastClass && (
                      <span className="community-activity-history">
                        Última clase: {classDate(item.lastClass)} · {item.attended}{" "}
                        {item.attended === 1 ? "asistencia" : "asistencias"}
                        {item.missed > 0 && ` · ${item.missed} ${item.missed === 1 ? "falta" : "faltas"}`}
                      </span>
                    )}
                  </span>
                  {isUnderReview(item.activity.id) ? (
                    <span className="community-status">
                      En revisión: la institución la está actualizando
                    </span>
                  ) : (
                    <span className={`community-status ${item.status}`}>{statusLabels[item.status]}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
