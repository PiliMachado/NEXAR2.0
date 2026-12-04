import { useEffect, useRef } from "react"

export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancelar",
  danger = false,
  onConfirm,
  onCancel,
}: {
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    cancelRef.current?.focus()
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel()
    }
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      previous?.focus?.()
    }
  }, [onCancel])

  return (
    <div className="inst-overlay" onClick={onCancel}>
      <div
        className="inst-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="inst-dialog-title"
        aria-describedby="inst-dialog-message"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="inst-dialog-title">{title}</h2>
        <p id="inst-dialog-message">{message}</p>
        <div className="inst-dialog-actions">
          <button ref={cancelRef} type="button" className="inst-secondary-button" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={danger ? "inst-primary-button danger" : "inst-primary-button"}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
