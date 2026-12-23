import { useEffect, useRef, useState } from "react"
import { normalizeUruguayPhone } from "@/components/account/accountOptions"

export type AccountDataField = {
  name: string
  label: string
  kind: "name" | "email" | "phone"
  /** Mensaje si el campo queda vacío o muy corto (solo para "name"). */
  emptyMessage?: string
  autoComplete?: string
  placeholder?: string
}

/** Error que devuelve onSave (p. ej. "ese correo ya es de otra cuenta"). */
export type AccountDataError = { field: string; message: string } | null

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/

function validateField(field: AccountDataField, value: string): string | undefined {
  const text = value.trim()
  if (field.kind === "name") {
    return text.length < 2 ? (field.emptyMessage ?? "Escribí tu nombre y apellido.") : undefined
  }
  if (field.kind === "email") {
    if (!text) return "Escribí el correo electrónico."
    return emailPattern.test(text)
      ? undefined
      : "Revisá el correo: tiene que ser como nombre@correo.com."
  }
  if (!text) return "Escribí un número de celular."
  return normalizeUruguayPhone(text)
    ? undefined
    : "Revisá el número: tiene que tener 9 dígitos y empezar con 09, por ejemplo 099 123 456."
}

/**
 * Formulario para editar los datos de la cuenta desde el perfil, con las
 * mismas validaciones del registro. Al guardar, el celular queda con el
 * formato "099 123 456".
 */
export default function AccountDataForm({
  idPrefix,
  fields,
  initial,
  onSave,
  onCancel,
  note,
}: {
  idPrefix: string
  fields: AccountDataField[]
  initial: Record<string, string>
  onSave: (values: Record<string, string>) => AccountDataError
  onCancel: () => void
  note?: string
}) {
  const [values, setValues] = useState<Record<string, string>>(initial)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    document.getElementById(`${idPrefix}-${fields[0]?.name}`)?.focus()
    // Solo al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function focus(name: string) {
    const element = document.getElementById(`${idPrefix}-${name}`)
    element?.focus()
    element?.scrollIntoView({ block: "center", behavior: "smooth" })
  }

  function submit() {
    const nextErrors: Record<string, string | undefined> = {}
    for (const field of fields) nextErrors[field.name] = validateField(field, values[field.name] ?? "")
    const first = fields.find((field) => nextErrors[field.name])
    if (first) {
      setErrors(nextErrors)
      focus(first.name)
      return
    }
    const clean: Record<string, string> = {}
    for (const field of fields) {
      const value = (values[field.name] ?? "").trim()
      clean[field.name] =
        field.kind === "phone" ? (normalizeUruguayPhone(value) ?? value) : value
    }
    const error = onSave(clean)
    if (error) {
      setErrors({ [error.field]: error.message })
      focus(error.field)
    }
  }

  return (
    <form
      ref={formRef}
      className="account-data-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div className="registration-fields">
        {fields.map((field) => {
          const error = errors[field.name]
          const errorId = `${idPrefix}-${field.name}-error`
          return (
            <label key={field.name}>
              {field.label}
              <input
                id={`${idPrefix}-${field.name}`}
                name={field.name}
                type={field.kind === "email" ? "email" : field.kind === "phone" ? "tel" : "text"}
                inputMode={field.kind === "phone" ? "tel" : undefined}
                autoComplete={field.autoComplete}
                placeholder={field.placeholder}
                value={values[field.name] ?? ""}
                onChange={(event) => {
                  const value = event.target.value
                  setValues((current) => ({ ...current, [field.name]: value }))
                  if (errors[field.name]) {
                    setErrors((current) => ({ ...current, [field.name]: undefined }))
                  }
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
              />
              {error && (
                <span className="registration-field-error" id={errorId} role="alert">
                  {error}
                </span>
              )}
            </label>
          )
        })}
      </div>
      {note && <p className="account-note account-data-note">{note}</p>}
      <div className="account-data-actions">
        <button type="submit" className="account-panel-button">
          Guardar cambios
        </button>
        <button type="button" className="account-step-secondary" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
