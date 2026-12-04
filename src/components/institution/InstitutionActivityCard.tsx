import { type ReactNode } from "react"
import { type CatalogActivity } from "@/catalog"

/**
 * Tarjeta con el mismo diseño que las del listado (clases .listing-card).
 * Sin `actions` funciona como vista previa; con `actions` es la tarjeta del panel.
 */
export default function InstitutionActivityCard({
  activity,
  meta,
  actions,
  preview = false,
}: {
  activity: CatalogActivity
  meta?: ReactNode
  actions?: ReactNode
  preview?: boolean
}) {
  const name = activity.name || "Nombre de la actividad"
  return (
    <article
      className={`listing-card inst-card${preview ? " preview" : ""}`}
      aria-label={preview ? "Vista previa de la tarjeta" : activity.name}
    >
      <div className="card-media">
        {activity.image ? (
          <img className="listing-card-photo" src={activity.image} alt="" />
        ) : (
          <div className="listing-card-photo inst-photo-placeholder">Acá va la foto</div>
        )}
        {activity.cost && (
          <span className={activity.cost === "Gratis" ? "cost free" : "cost"}>{activity.cost}</span>
        )}
      </div>
      <div className="listing-card-heading">
        <div>
          <p className="category">{activity.category || "Categoría"}</p>
          <h3 className={activity.name ? undefined : "inst-placeholder-text"}>{name}</h3>
        </div>
      </div>
      <p className={activity.place ? "listing-place" : "listing-place inst-placeholder-text"}>
        {activity.place || "Lugar a definir"}
      </p>
      <p className="schedule">
        <img src="/assets/03a3c.svg" alt="" />
        <span className={activity.schedule ? undefined : "inst-placeholder-text"}>
          {activity.schedule || "Día y horario a definir"}
        </span>
      </p>
      {meta && <div className="inst-card-meta">{meta}</div>}
      <div className="listing-card-footer">
        <span>✓ {activity.institution}</span>
      </div>
      {actions && <div className="inst-card-actions">{actions}</div>}
    </article>
  )
}
