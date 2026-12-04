import { type InputHTMLAttributes, useState } from "react"
import useDialog from "@/lib/useDialog"
import { type RegistrationData } from "@/types"

type FieldName = "fullName" | "phone" | "email" | "password" | "passwordConfirmation"
type FieldErrors = Partial<Record<FieldName, string>>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/

function validate(values: Record<FieldName, string>): FieldErrors {
  const errors: FieldErrors = {}
  if (values.fullName.trim().length < 2) {
    errors.fullName = "Escribí tu nombre y apellido."
  }
  const phoneDigits = values.phone.replace(/[\s-]/g, "")
  if (!phoneDigits) {
    errors.phone = "Escribí tu número de celular."
  } else if (!/^\d{8,9}$/.test(phoneDigits)) {
    errors.phone = "Revisá el número: tiene que tener 8 o 9 dígitos, por ejemplo 099 123 456."
  }
  if (!values.email.trim()) {
    errors.email = "Escribí tu correo electrónico."
  } else if (!emailPattern.test(values.email.trim())) {
    errors.email = "Revisá el correo: tiene que ser como nombre@correo.com."
  }
  if (values.password.length < 6) {
    errors.password = "La contraseña tiene que tener al menos 6 caracteres."
  }
  if (!values.passwordConfirmation) {
    errors.passwordConfirmation = "Repetí la contraseña."
  } else if (values.password !== values.passwordConfirmation) {
    errors.passwordConfirmation = "Las contraseñas no coinciden."
  }
  return errors
}

export default function RegistrationModal({
  onClose,
  onRegister,
  activityName,
}: {
  onClose: () => void
  onRegister: (data: RegistrationData) => void
  activityName?: string
}) {
  const dialogRef = useDialog<HTMLFormElement>(onClose)
  const [values, setValues] = useState<Record<FieldName, string>>({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    passwordConfirmation: "",
  })
  const [errors, setErrors] = useState<FieldErrors>({})

  function update(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: undefined }))
    }
  }

  function field(
    name: FieldName,
    label: string,
    input: InputHTMLAttributes<HTMLInputElement>,
  ) {
    const error = errors[name]
    const errorId = `registration-${name}-error`
    return (
      <label>
        {label}
        <input
          {...input}
          id={`registration-${name}`}
          name={name}
          value={values[name]}
          onChange={(event) => update(name, event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          required
        />
        {error && (
          <span className="registration-field-error" id={errorId} role="alert">
            {error}
          </span>
        )}
      </label>
    )
  }

  return (
    <div
      className="registration-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="registration-title"
    >
      <form
        ref={dialogRef}
        className="registration-modal"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          const nextErrors = validate(values)
          setErrors(nextErrors)
          const firstInvalid = (Object.keys(nextErrors) as FieldName[]).find(
            (name) => nextErrors[name],
          )
          if (firstInvalid) {
            document.getElementById(`registration-${firstInvalid}`)?.focus()
            return
          }
          onRegister({
            fullName: values.fullName.trim(),
            phone: values.phone.trim(),
            email: values.email.trim(),
          })
        }}
      >
        <button
          type="button"
          className="registration-close"
          onClick={onClose}
          aria-label="Cerrar registro"
        >
          ×
        </button>
        <div className="registration-heading">
          <span>
            <img src="/assets/06909.svg" alt="" />
          </span>
          <div>
            <small>NEXAR COMUNIDAD</small>
            <h2 id="registration-title">Creá tu cuenta para participar</h2>
          </div>
        </div>
        {activityName && (
          <p className="registration-intro registration-activity">
            Te estás registrando para: <strong>{activityName}</strong>
          </p>
        )}
        <p className="registration-intro">
          Si querés ser parte de esta actividad tenés que registrarte. Para eso
          te pedimos los siguientes datos:
        </p>
        <div className="registration-fields">
          {field("fullName", "Nombre y apellido", {
            autoComplete: "name",
            placeholder: "Escribí tu nombre completo",
          })}
          {field("phone", "Número de celular", {
            type: "tel",
            inputMode: "tel",
            autoComplete: "tel",
            placeholder: "Ej.: 099 123 456",
          })}
          {field("email", "Correo electrónico", {
            type: "email",
            autoComplete: "email",
            placeholder: "nombre@correo.com",
          })}
          <div>
            {field("password", "Contraseña", {
              type: "password",
              autoComplete: "new-password",
              placeholder: "Mínimo 6 caracteres",
            })}
            {field("passwordConfirmation", "Confirmación de contraseña", {
              type: "password",
              autoComplete: "new-password",
              placeholder: "Repetí tu contraseña",
            })}
          </div>
        </div>
        <button type="submit" className="registration-submit">
          Confirmar y crear cuenta
        </button>
        <small className="registration-note">
          Este registro es simbólico para recorrer el prototipo.
        </small>
      </form>
    </div>
  )
}
