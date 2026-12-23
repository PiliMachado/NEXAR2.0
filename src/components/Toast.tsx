type ToastProps = {
  /** Texto del aviso. Por defecto, el aviso de "guardado". */
  message?: string
  /** Texto del botón de acción (opcional). */
  actionLabel?: string
  /** Acción del botón. Si no se pasa, el aviso se muestra sin botón. */
  onAction?: () => void
  /** Compatibilidad con el uso anterior: equivale a onAction con "Ver mis guardados". */
  onView?: () => void
  /** "info": aviso o advertencia (ícono "i" en vez del ✓). */
  tone?: "success" | "info"
}

export default function Toast({
  message = "Guardado en tu perfil",
  actionLabel,
  onAction,
  onView,
  tone = "success",
}: ToastProps) {
  const action = onAction ?? onView
  const label = actionLabel ?? (onView ? "Ver mis guardados" : undefined)

  return (
    <div className="toast" role="status" aria-live="polite">
      <span className={tone === "info" ? "toast-check toast-info" : "toast-check"} aria-hidden="true">
        {tone === "info" ? "i" : "✓"}
      </span>
      <span>{message}</span>
      {action && label && <button onClick={action}>{label}</button>}
    </div>
  )
}
