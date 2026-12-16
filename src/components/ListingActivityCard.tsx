import CapacityBadge from "@/components/CapacityBadge"
import { type Activity } from "@/types"

export default function ListingActivityCard({
  activity,
  onOpen,
  highlighted = false,
}: {
  activity: Activity
  onOpen?: (activity: Activity) => void
  /** Resalta la tarjeta ("Tu actividad"): la institución viene a ver la suya. */
  highlighted?: boolean
}) {
  return (
    <article
      className={
        highlighted
          ? "listing-card clickable-card highlighted"
          : "listing-card clickable-card"
      }
      id={highlighted ? "actividad-destacada" : undefined}
      role="button"
      tabIndex={onOpen ? 0 : -1}
      onClick={() => onOpen?.(activity)}
      onKeyDown={(event) => {
        if (onOpen && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault()
          onOpen(activity)
        }
      }}
      aria-label={`${highlighted ? "Tu actividad: " : ""}Ver detalle de ${activity.name}`}
    >
      <div className="card-media">
        <img className="listing-card-photo" src={activity.image} alt="" />
        {highlighted && (
          <span className="completed-badge highlight-tag">Tu actividad</span>
        )}
        <CapacityBadge activity={activity} />
        <span className={activity.cost === "Gratis" ? "cost free" : "cost"}>
          {activity.cost}
        </span>
      </div>
      <div className="listing-card-heading">
        <div>
          <p className="category">{activity.category}</p>
          <h3>{activity.name}</h3>
        </div>
      </div>
      <p className="listing-place">{activity.place}</p>
      <p className="schedule">
        <img src="/assets/03a3c.svg" alt="" />
        {activity.schedule}
      </p>
      <div className="listing-card-footer">
        <span>✓ {activity.institution}</span>
        <button
          onClick={(event) => {
            event.stopPropagation()
            onOpen?.(activity)
          }}
        >
          Ver actividad
          <img src="/assets/d5002.svg" alt="" />
        </button>
      </div>
    </article>
  )
}
