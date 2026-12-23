import { useState } from "react"
import { type RegistrationInitialMode } from "@/components/RegistrationModal"
import { checkResetToken, resetPasswordWithToken } from "@/lib/storage"
import "@/styles/accounts.css"

type Field = "next" | "repeat"

/**
 * Elegir una contraseña nueva desde el link del mail o del WhatsApp
 * (#/recuperar/<token>). El link vence en 1 hora y sirve una sola vez.
 */
export default function RecoverPasswordPage({
  token,
  onDone,
}: {
  token?: string
  /** Sin modo: al inicio. Con modo: abre el registro en Ingresar u "Olvidé mi contraseña". */
  onDone?: (mode?: RegistrationInitialMode) => void
}) {
  // Se lee una vez: si después de guardar se da de baja el link, la pantalla sigue en "¡Listo!".
  const [info] = useState(() => checkResetToken(token))
  const [values, setValues] = useState<Record<Field, string>>({ next: "", repeat: "" })
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [done, setDone] = useState(false)
  const [failed, setFailed] = useState(false)

  const loginType = info?.kind === "institution" ? "institution" : "senior"

  function submit() {
    const nextErrors: Partial<Record<Field, string>> = {}
    if (values.next.length < 6) {
      nextErrors.next = "La contraseña nueva tiene que tener al menos 6 caracteres."
    }
    if (!values.repeat) nextErrors.repeat = "Repetí la contraseña nueva."
    else if (values.repeat !== values.next) nextErrors.repeat = "Las contraseñas no coinciden."
    setErrors(nextErrors)
    const first = (["next", "repeat"] as Field[]).find((name) => nextErrors[name])
    if (first) {
      document.getElementById(`recover-${first}`)?.focus()
      return
    }
    if (!token || !resetPasswordWithToken(token, values.next)) {
      setFailed(true)
      return
    }
    setDone(true)
    window.setTimeout(() => document.getElementById("recover-title")?.focus(), 0)
  }

  const invalid = !info || failed

  return (
    <main className="public-page account-recover-page">
      <section className="about-card account-recover-card" aria-labelledby="recover-title">
        <div className="registration-heading">
          <span>
            <img src="/assets/06909.svg" alt="" />
          </span>
          <div>
            <small>NEXAR COMUNIDAD</small>
            <h1 id="recover-title" tabIndex={-1}>
              {done
                ? "¡Listo! Ya podés ingresar con tu nueva contraseña"
                : invalid
                  ? "Este link ya no sirve"
                  : "Elegí una contraseña nueva"}
            </h1>
          </div>
        </div>

        {done ? (
          <>
            <p className="account-success">
              ✓ Guardamos tu contraseña nueva. La próxima vez ingresá con{" "}
              {info?.kind === "institution" ? "tu usuario" : "tu correo"} y esta contraseña.
            </p>
            <button
              type="button"
              className="account-panel-button"
              onClick={() => onDone?.({ type: loginType, step: "login" })}
            >
              Ingresar
            </button>
          </>
        ) : invalid ? (
          <>
            <p>
              El link venció o ya se usó. Los links para cambiar la contraseña duran 1 hora y
              sirven una sola vez. Pedí uno nuevo y te lo mandamos por mail y WhatsApp.
            </p>
            <div className="account-data-actions">
              <button
                type="button"
                className="account-panel-button"
                onClick={() => onDone?.({ type: "senior", step: "forgot" })}
              >
                Pedir otro link
              </button>
              <button type="button" className="account-step-secondary" onClick={() => onDone?.()}>
                Ir al inicio
              </button>
            </div>
          </>
        ) : (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              submit()
            }}
          >
            <p>
              Hola, {info.name.split(" ")[0]}. Estás cambiando la contraseña de{" "}
              <strong className="account-recover-id">{info.id}</strong>. Tiene que tener al menos 6
              caracteres.
            </p>
            <div className="registration-fields">
              {(
                [
                  ["next", "Contraseña nueva", "Mínimo 6 caracteres"],
                  ["repeat", "Repetí la contraseña nueva", "Repetí tu contraseña"],
                ] as const
              ).map(([name, label, placeholder]) => {
                const error = errors[name]
                return (
                  <label key={name}>
                    {label}
                    <input
                      id={`recover-${name}`}
                      type="password"
                      autoComplete="new-password"
                      placeholder={placeholder}
                      value={values[name]}
                      onChange={(event) => {
                        const value = event.target.value
                        setValues((current) => ({ ...current, [name]: value }))
                        if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }))
                      }}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `recover-${name}-error` : undefined}
                    />
                    {error && (
                      <span
                        className="registration-field-error"
                        id={`recover-${name}-error`}
                        role="alert"
                      >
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
          </form>
        )}
      </section>
    </main>
  )
}
