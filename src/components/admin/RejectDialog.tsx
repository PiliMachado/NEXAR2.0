import { useEffect, useRef, useState } from "react"
import Chip from "@/components/institution/Chip"
import { rejectionReasons } from "@/lib/verification"

/** Pide el motivo para no aprobar: opciones rápidas + texto. */
export default function RejectDialog({
  activityName,
  onCancel,
  onConfirm,
}: {
  activityName: string
  onCancel: () => void
  onConfirm: (note: string) => void
}) {
  const [reason, setReason] = useState<string | null>(null)
  const [detail, setDetail] = useState("")
  const [error, setError] = useState("")
  const firstRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    firstRef.current?.querySelector<HTMLElement>("button")?.focus()
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel()
    }
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      previous?.focus?.()
    }
  }, [onCancel])

  function confirm() {
    if (!reason) {
      setError("Elegí un motivo.")
      return
    }
    if (reason === "Otro" && detail.trim().length < 4) {
      setError("Contá brevemente el motivo para que la institución pueda corregirlo.")
      return
    }
    const note = reason === "Otro" ? detail.trim() : detail.trim() ? `${reason}: ${detail.trim()}` : reason
    onConfirm(note)
  }

  return (
    <div className="inst-overlay" onClick={onCancel}>
      <div
        className="inst-dialog admin-reject-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-reject-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="admin-reject-title">No aprobar «{activityName}»</h2>
        <p>La institución va a ver este motivo y el botón para corregir y reenviar.</p>

        <div className="inst-chips" role="group" aria-label="Motivo" ref={firstRef}>
          {rejectionReasons.map((option) => (
            <Chip
              key={option}
              selected={reason === option}
              onClick={() => {
                setReason(option)
                setError("")
              }}
            >
              {option}
            </Chip>
          ))}
        </div>

        <label className="inst-label" htmlFor="admin-reject-detail">
          {reason === "Otro" ? "Motivo" : "Detalle para la institución (opcional)"}
        </label>
        <textarea
          id="admin-reject-detail"
          className="inst-input inst-textarea"
          rows={3}
          maxLength={300}
          value={detail}
          placeholder="Por ejemplo: falta la dirección exacta de la sede."
          onChange={(event) => {
            setDetail(event.target.value)
            setError("")
          }}
        />

        {error && (
          <p className="inst-error" role="alert">
            <span aria-hidden="true">!</span>
            {error}
          </p>
        )}

        <div className="inst-dialog-actions">
          <button type="button" className="inst-secondary-button" onClick={onCancel}>
            Cancelar
          </button>
          <button type="button" className="inst-primary-button danger" onClick={confirm}>
            No aprobar
          </button>
        </div>
      </div>
    </div>
  )
}
