import { forwardRef } from "react"
import OccupancyMeter from "@/components/institution/OccupancyMeter"
import { type Capacity } from "@/lib/enrollments"
import {
  activityStatus,
  type ActivityKind,
  type InstitutionActivity,
  type VerificationStatus,
} from "@/lib/institutionActivities"

export const kindNames: Record<ActivityKind, string> = {
  course: "Curso",
  single: "Charla (un solo día)",
  ongoing: "Todo el año",
}

export const statusLabels: Record<VerificationStatus, { icon: string; text: string }> = {
  pending: { icon: "⏳", text: "Pendiente de verificación de Astur" },
  approved: { icon: "✓", text: "Verificada por Astur" },
  rejected: { icon: "✕", text: "No aprobada" },
}

/** Etiqueta del estado de verificación (texto + ícono, nunca solo color). */
export function StatusTag({ status }: { status: VerificationStatus }) {
  const label = statusLabels[status]
  return (
    <span className={`inst-status-tag ${status}`}>
      <span aria-hidden="true">{label.icon}</span> {label.text}
    </span>
  )
}

/**
 * Tira ancha del panel de la institución: foto chica, datos de la actividad,
 * cuánta gente se va anotando y las acciones (ver, editar, eliminar).
 */
const InstitutionActivityStrip = forwardRef<
  HTMLElement,
  {
    activity: InstitutionActivity
    capacity: Capacity
    highlighted?: boolean
    /** Texto de la etiqueta cuando está resaltada. */
    highlightLabel?: string
    /** Ver en el sitio público (solo aprobadas). */
    onView: () => void
    /** Vista previa de la tarjeta (pendientes y no aprobadas). */
    onPreview: () => void
    /** Marcar asistencia (solo aprobadas). */
    onAttendance: () => void
    onEdit: () => void
    onDelete: () => void
  }
>(function InstitutionActivityStrip(
  {
    activity,
    capacity,
    highlighted,
    highlightLabel = "Recién enviada",
    onView,
    onPreview,
    onAttendance,
    onEdit,
    onDelete,
  },
  ref,
) {
  const { details } = activity
  const status = activityStatus(activity)
  const titleId = `strip-${activity.id}`
  return (
    <article
      ref={ref}
      className={`inst-strip status-${status}${highlighted ? " highlighted" : ""}`}
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      <div className="inst-strip-media">
        {activity.image ? (
          <img src={activity.image} alt="" />
        ) : (
          <div className="inst-strip-noimage">Sin foto</div>
        )}
      </div>

      <div className="inst-strip-info">
        <StatusTag status={status} />
        <div className="inst-strip-tags">
          {details.kind && <span className="inst-kind-tag">{kindNames[details.kind]}</span>}
          {activity.category && <span className="inst-strip-category">{activity.category}</span>}
          {highlighted && <span className="inst-strip-new">{highlightLabel}</span>}
        </div>
        <h3 id={titleId}>{activity.name}</h3>
        <p className="inst-strip-line">
          <img src="/assets/03a3c.svg" alt="" />
          <span>
            <span className="inst-visually-hidden">Horario: </span>
            {activity.schedule || "Día y horario a definir"}
          </span>
        </p>
        <p className="inst-strip-line">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
            <path
              d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
          <span>
            <span className="inst-visually-hidden">Lugar: </span>
            {activity.place || "Lugar a definir"}
          </span>
        </p>
      </div>

      <div className="inst-strip-occupancy">
        {status === "approved" ? (
          <OccupancyMeter capacity={capacity} />
        ) : status === "pending" ? (
          <div className="inst-review-state pending">
            <p className="inst-review-state-title">Esperando la revisión de Astur</p>
            <p>Todavía no se ve en NEXAR. Te avisamos cuando esté publicada.</p>
          </div>
        ) : (
          <div className="inst-review-state rejected">
            <p className="inst-review-state-title">Astur no la aprobó</p>
            <p>
              <strong>Motivo:</strong> {activity.reviewNote || "Sin motivo"}
            </p>
          </div>
        )}
      </div>

      <div className={`inst-strip-actions ${status}`}>
        {status === "approved" && (
          <>
            <button type="button" className="inst-primary-button" onClick={onView}>
              Ver actividad
            </button>
            <button type="button" className="inst-secondary-button" onClick={onAttendance}>
              Asistencia
            </button>
            <button type="button" className="inst-secondary-button" onClick={onEdit}>
              Editar
            </button>
          </>
        )}
        {status === "pending" && (
          <>
            <button type="button" className="inst-primary-button" onClick={onPreview}>
              Vista previa
            </button>
            <button type="button" className="inst-secondary-button" onClick={onEdit}>
              Editar
            </button>
          </>
        )}
        {status === "rejected" && (
          <>
            <button type="button" className="inst-primary-button" onClick={onEdit}>
              Corregir y reenviar
            </button>
            <button type="button" className="inst-secondary-button" onClick={onPreview}>
              Vista previa
            </button>
          </>
        )}
        <button type="button" className="inst-secondary-button danger" onClick={onDelete}>
          Eliminar
        </button>
      </div>
    </article>
  )
})

export default InstitutionActivityStrip
