import { type ReactNode } from "react"

/** Bloque de un campo: título, ayuda opcional, contenido y error amable al lado. */
export default function Field({
  id,
  title,
  hint,
  error,
  optional = false,
  children,
}: {
  id: string
  title: string
  hint?: string
  error?: string
  optional?: boolean
  children: ReactNode
}) {
  return (
    <section
      className={error ? "inst-field has-error" : "inst-field"}
      role="group"
      aria-labelledby={`${id}-title`}
      aria-describedby={error ? `${id}-error` : undefined}
      data-field={id}
    >
      <div className="inst-field-heading">
        <h3 id={`${id}-title`}>
          {title}
          {optional && <span className="inst-optional"> (opcional)</span>}
        </h3>
        {hint && <p>{hint}</p>}
      </div>
      {children}
      {error && (
        <p className="inst-error" id={`${id}-error`} role="alert">
          <span aria-hidden="true">!</span>
          {error}
        </p>
      )}
    </section>
  )
}
