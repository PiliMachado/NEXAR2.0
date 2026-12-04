import { useEffect, useState } from "react"
import { type RegistrationData } from "@/types"

export default function RegistrationModal({
  onClose,
  onRegister,
}: {
  onClose: () => void
  onRegister: (data: RegistrationData) => void
}) {
  const [password, setPassword] = useState("")
  const [passwordConfirmation, setPasswordConfirmation] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", closeOnEscape)
    return () => window.removeEventListener("keydown", closeOnEscape)
  }, [onClose])

  return (
    <div
      className="registration-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="registration-title"
    >
      <form
        className="registration-modal"
        onSubmit={(event) => {
          event.preventDefault()
          if (password !== passwordConfirmation) {
            setError("Las contraseñas no coinciden.")
            return
          }
          const form = new FormData(event.currentTarget)
          onRegister({
            fullName: String(form.get("fullName")),
            phone: String(form.get("phone")),
            email: String(form.get("email")),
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
        <p className="registration-intro">
          Si querés ser parte de esta actividad tenés que registrarte. Para eso
          te pedimos los siguientes datos:
        </p>
        <div className="registration-fields">
          <label>
            Nombre y apellido
            <input
              name="fullName"
              autoComplete="name"
              placeholder="Escribí tu nombre completo"
              required
            />
          </label>
          <label>
            Número de celular
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="Ej.: 099 123 456"
              required
            />
          </label>
          <label>
            Correo electrónico
            <input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nombre@correo.com"
              required
            />
          </label>
          <div>
            <label>
              Contraseña
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Mínimo 6 caracteres"
                minLength={6}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setError("")
                }}
                required
              />
            </label>
            <label>
              Confirmación de contraseña
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Repetí tu contraseña"
                minLength={6}
                value={passwordConfirmation}
                onChange={(event) => {
                  setPasswordConfirmation(event.target.value)
                  setError("")
                }}
                required
              />
            </label>
          </div>
        </div>
        {error && (
          <p className="registration-error" role="alert">
            {error}
          </p>
        )}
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
