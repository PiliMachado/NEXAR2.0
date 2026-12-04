import { type Activity } from "@/types"

export default function ListingActivityCard({
  activity,
  onOpen,
}: {
  activity: Activity
  onOpen?: (activity: Activity) => void
}) {
  return (
    <article
      className="listing-card clickable-card"
      role="button"
      tabIndex={onOpen ? 0 : -1}
      onClick={() => onOpen?.(activity)}
      onKeyDown={(event) => {
        if (onOpen && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault()
          onOpen(activity)
        }
      }}
      aria-label={`Ver detalle de ${activity.name}`}
    >
      <div className="card-media">
        <img className="listing-card-photo" src={activity.image} alt="" />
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
