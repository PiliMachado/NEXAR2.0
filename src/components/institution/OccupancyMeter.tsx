import PeopleIcon from "@/components/institution/PeopleIcon"
import { isFull, type Capacity } from "@/lib/enrollments"

/**
 * Cantidad de gente anotada: "12/30 personas" con barra de ocupación,
 * o "12 personas anotadas" si la actividad no tiene límite de lugares.
 */
export default function OccupancyMeter({
  capacity,
  showInquiries = true,
}: {
  capacity: Capacity
  showInquiries?: boolean
}) {
  const { taken, total, inquiries } = capacity
  const full = isFull(capacity)
  const percent = total ? Math.min(100, Math.round((taken / total) * 100)) : 0
  const free = total === null ? null : Math.max(0, total - taken)

  return (
    <div className={full ? "inst-occupancy full" : "inst-occupancy"}>
      <p className="inst-occupancy-count">
        <PeopleIcon />
        {total === null ? (
          <span>
            <strong>{taken}</strong> {taken === 1 ? "persona anotada" : "personas anotadas"}
          </span>
        ) : (
          <span>
            <strong>
              {taken}/{total}
            </strong>{" "}
            personas
          </span>
        )}
      </p>
      {total !== null && (
        <div
          className="inst-occupancy-bar"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={Math.min(taken, total)}
          aria-label={`${taken} de ${total} lugares ocupados`}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
      )}
      <p className="inst-occupancy-note">
        {total === null
          ? "Sin límite de lugares"
          : full
            ? "Lugares completos"
            : `${free} ${free === 1 ? "lugar libre" : "lugares libres"}`}
        {showInquiries && inquiries > 0 && (
          <span className="inst-occupancy-inquiries">
            {inquiries} {inquiries === 1 ? "consulta" : "consultas"}
          </span>
        )}
      </p>
    </div>
  )
}
