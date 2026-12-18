import CapacityBadge from "@/components/CapacityBadge"
import { type HomeCarouselActivity } from "@/data/home"
import { findActivityByName } from "@/lib/activityRoutes"

export default function HomeActivityCard({
  activity,
  onOpen,
}: {
  activity: HomeCarouselActivity
  onOpen: () => void
}) {
  // Se cuentan los lugares de la actividad real que abre la tarjeta.
  const target = findActivityByName(activity.name, activity.place) ?? activity
  return (
    <article
      className="home-activity-card clickable-card"
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onOpen()
        }
      }}
      aria-label={`Ver detalle de ${activity.name}`}
    >
      <div className="card-media">
        <img className="home-card-photo" src={activity.image} alt="" />
        <CapacityBadge activity={target} />
        <span className={activity.cost === "Gratis" ? "cost free" : "cost"}>
          {activity.cost}
        </span>
      </div>
      <div className="home-card-heading">
        <div>
          <p className="category">{activity.category}</p>
          <h3>{activity.name}</h3>
        </div>
      </div>
      <p className="home-card-place">{activity.place}</p>
      <p className="schedule">
        <img src="/assets/03a3c.svg" alt="" />
        {activity.schedule}
      </p>
      <div className="home-card-footer">
        <span>
          ✓ {(activity.institution ?? "UNI 3").replace(" · Verificada", "")} · Verificada
        </span>
        <button
          onClick={(event) => {
            event.stopPropagation()
            onOpen()
          }}
        >
          Ver actividad
          <img src="/assets/d5002.svg" alt="" />
        </button>
      </div>
    </article>
  )
}
