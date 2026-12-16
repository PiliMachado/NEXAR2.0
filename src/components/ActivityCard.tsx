import CapacityBadge from "@/components/CapacityBadge"
import { BookmarkIcon, ClockIcon } from "@/components/icons"
import { type Activity } from "@/types"

type ActivityCardProps = {
  activity: Activity
  saved: boolean
  onToggle: (activity: Activity) => void
  onOpen: (activity: Activity) => void
}

export default function ActivityCard({
  activity,
  saved,
  onToggle,
  onOpen,
}: ActivityCardProps) {
  return (
    <article
      className="activity-card clickable-card"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(activity)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onOpen(activity)
        }
      }}
      aria-label={`Ver detalle de ${activity.name}`}
    >
      <div className="card-media">
        <img className="activity-photo" src={activity.image} alt="" />
        <CapacityBadge activity={activity} />
        <span className={activity.cost === "Gratis" ? "cost free" : "cost"}>
          {activity.cost}
        </span>
      </div>
      <div className="card-heading">
        <div>
          <p className="category">{activity.category}</p>
          <h3>{activity.name}</h3>
        </div>
      </div>
      <div className="card-details">
        <p>{activity.place}</p>
        <p className="schedule">
          <ClockIcon />
          {activity.schedule}
        </p>
      </div>
      <div className="card-footer">
        <span>✓ {activity.institution}</span>
        <button
          className={saved ? "save-button saved" : "save-button"}
          onClick={(event) => {
            event.stopPropagation()
            onToggle(activity)
          }}
          aria-pressed={saved}
          aria-label={`${
            saved ? "Quitar de guardados" : "Guardar"
          } ${activity.name}`}
        >
          <BookmarkIcon filled={saved} />
          {saved ? "Guardado" : "Guardar"}
        </button>
      </div>
    </article>
  )
}
