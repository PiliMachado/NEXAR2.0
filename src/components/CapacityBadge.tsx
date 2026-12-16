import { useEffect, useState } from "react"
import {
  activityCapacity,
  capacityLabel,
  isFull,
  onEnrollmentsChange,
  type Capacity,
} from "@/lib/enrollments"
import "@/styles/capacity.css"

type CapacityActivity = { id: string }

/** Lugares de una actividad; se recalcula cuando alguien se anota. */
export function useCapacity(activity: CapacityActivity): Capacity {
  const [, setVersion] = useState(0)
  useEffect(() => {
    const refresh = () => setVersion((value) => value + 1)
    const stop = onEnrollmentsChange(refresh)
    // Otra pestaña del mismo navegador también puede anotar gente.
    window.addEventListener("storage", refresh)
    return () => {
      stop()
      window.removeEventListener("storage", refresh)
    }
  }, [])
  const capacity = activityCapacity(activity)
  // Defensa: nunca mostrar números negativos ni por encima del total.
  const taken = Math.max(0, capacity.taken)
  return {
    ...capacity,
    taken: capacity.total === null ? taken : Math.min(capacity.total, taken),
  }
}

export function PeopleIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="9" cy="8" r="3.25" />
      <path d="M3 19.25c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5" />
      <path d="M15.25 4.95a3.25 3.25 0 0 1 0 6.1" />
      <path d="M17.5 14.1c2.1.6 3.5 2.6 3.5 5.15" />
    </svg>
  )
}

function capacityText(capacity: Capacity) {
  if (capacity.total === null) {
    return capacity.taken === 1
      ? "1 persona anotada"
      : `${capacity.taken} personas anotadas`
  }
  return `${capacity.taken} de ${capacity.total} lugares ocupados`
}

/**
 * Contador de lugares: "12/30" con ícono de personas en las tarjetas, o
 * barra de progreso en la ficha de detalle ("detail").
 */
export default function CapacityBadge({
  activity,
  variant = "card",
}: {
  activity: CapacityActivity
  variant?: "card" | "detail"
}) {
  const capacity = useCapacity(activity)
  const full = isFull(capacity)
  const left =
    capacity.total === null ? null : Math.max(0, capacity.total - capacity.taken)

  if (variant === "card") {
    return (
      <span
        className={full ? "capacity-badge full" : "capacity-badge"}
        role="img"
        aria-label={full ? `Completo: ${capacityText(capacity)}` : capacityText(capacity)}
      >
        <PeopleIcon />
        <span aria-hidden="true">{full ? "Completo" : capacityLabel(capacity)}</span>
      </span>
    )
  }

  const percent =
    capacity.total === null || capacity.total === 0
      ? 0
      : Math.min(100, Math.round((capacity.taken / capacity.total) * 100))

  return (
    <div className={full ? "capacity-detail full" : "capacity-detail"}>
      <span className="detail-fact-icon capacity-detail-icon">
        <PeopleIcon />
      </span>
      <div className="capacity-detail-body">
        <strong>Lugares</strong>
        {capacity.total === null ? (
          <p>{capacityText(capacity)} · Sin límite de lugares</p>
        ) : (
          <>
            <div
              className="capacity-bar"
              role="progressbar"
              aria-label="Lugares ocupados"
              aria-valuemin={0}
              aria-valuemax={capacity.total}
              aria-valuenow={capacity.taken}
              aria-valuetext={capacityText(capacity)}
            >
              <span style={{ width: `${percent}%` }} />
            </div>
            <p>
              {capacityText(capacity)}
              {full ? " · Completo" : left !== null && left > 3 ? ` · Quedan ${left}` : ""}
            </p>
            {!full && left !== null && left <= 3 && (
              <p className="capacity-few">
                {left === 1 ? "¡Queda 1 lugar!" : `¡Quedan ${left} lugares!`}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}

/** Aviso bajo el botón principal cuando la actividad está completa. */
export function CapacityFullNotice({ activity }: { activity: CapacityActivity }) {
  const capacity = useCapacity(activity)
  if (!isFull(capacity)) return null
  return (
    <p className="capacity-full-notice" role="status">
      Esta actividad está completa; podés consultar por lista de espera.
    </p>
  )
}
