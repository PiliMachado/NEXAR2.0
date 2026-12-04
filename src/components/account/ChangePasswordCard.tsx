import { useState } from "react"
import { changeInstitutionPassword } from "@/lib/storage"

type Field = "current" | "next" | "repeat"
type Errors = Partial<Record<Field, string>>

const labels: Record<Field, string> = {
  current: "Contraseña actual",
  next: "Contraseña nueva",
  repeat: "Repetí la contraseña nueva",
}

/** Cambio de contraseña de la cuenta de institución (perfil). */
export default function ChangePasswordCard({ nexarUser }: { nexarUser?: string }) {
  const [values, setValues] = useState<Record<Field, string>>({
    current: "",
    next: "",
    repeat: "",
  })
  const [errors, setErrors] = useState<Errors>({})
  const [done, setDone] = useState(false)

  function submit() {
    const nextErrors: Errors = {}
    if (!values.current) nextErrors.current = "Escribí tu contraseña actual."
    if (values.next.length < 6) {
      nextErrors.next = "La contraseña nueva tiene que tener al menos 6 caracteres."
    } else if (values.next === values.current) {
      nextErrors.next = "La contraseña nueva tiene que ser distinta de la actual."
    }
    if (!values.repeat) {
      nextErrors.repeat = "Repetí la contraseña nueva."
    } else if (values.repeat !== values.next) {
      nextErrors.repeat = "Las contraseñas nuevas no coinciden."
    }
    if (
      !nextErrors.current &&
      !nextErrors.next &&
      !nextErrors.repeat &&
      !(nexarUser && changeInstitutionPassword(nexarUser, values.current, values.next))
    ) {
      nextErrors.current = "La contraseña actual no es correcta."
    }
    setErrors(nextErrors)
    const first = (["current", "next", "repeat"] as Field[]).find(
      (name) => nextErrors[name],
    )
    if (first) {
      document.getElementById(`change-password-${first}`)?.focus()
      setDone(false)
      return
    }
    setValues({ current: "", next: "", repeat: "" })
    setDone(true)
  }

  return (
    <section className="about-card account-password-card">
      <div className="about-title">
        <h2>Cambiar contraseña</h2>
      </div>
      <p>
        Si todavía usás la contraseña provisoria, te recomendamos cambiarla por
        una que te resulte fácil de recordar.
      </p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <div className="registration-fields">
          {(["current", "next", "repeat"] as Field[]).map((name) => {
            const error = errors[name]
            const errorId = `change-password-${name}-error`
            return (
              <label key={name}>
                {labels[name]}
                <input
                  id={`change-password-${name}`}
                  type="password"
                  autoComplete={name === "current" ? "current-password" : "new-password"}
                  value={values[name]}
                  onChange={(event) => {
                    const value = event.target.value
                    setValues((current) => ({ ...current, [name]: value }))
                    setDone(false)
                    if (errors[name]) {
                      setErrors((current) => ({ ...current, [name]: undefined }))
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
        <button type="submit" className="account-panel-button">
          Guardar contraseña nueva
        </button>
        {done && (
          <p className="account-success" role="status">
            ✓ Listo, cambiaste la contraseña. La próxima vez ingresá con la nueva.
          </p>
        )}
      </form>
    </section>
  )
}
