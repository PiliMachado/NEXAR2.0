type ToastProps = {
  /** Texto del aviso. Por defecto, el aviso de "guardado". */
  message?: string
  /** Texto del botón de acción (opcional). */
  actionLabel?: string
  /** Acción del botón. Si no se pasa, el aviso se muestra sin botón. */
  onAction?: () => void
  /** Compatibilidad con el uso anterior: equivale a onAction con "Ver mis guardados". */
  onView?: () => void
}

export default function Toast({
  message = "Guardado en tu perfil",
  actionLabel,
  onAction,
  onView,
}: ToastProps) {
  const action = onAction ?? onView
  const label = actionLabel ?? (onView ? "Ver mis guardados" : undefined)

  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="toast-check" aria-hidden="true">
        ✓
      </span>
      <span>{message}</span>
      {action && label && <button onClick={action}>{label}</button>}
    </div>
  )
}
