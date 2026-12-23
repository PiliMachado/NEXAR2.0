import { useState, type FormEvent } from "react"
import { ADMIN_DEMO_PASSWORD, ADMIN_DEMO_USER, checkAdminLogin } from "@/lib/verification"

/** Ingreso al panel de verificación de Astur (credenciales de demo). */
export default function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [user, setUser] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!user.trim() || !password) {
      setError("Escribí tu correo y tu contraseña.")
      return
    }
    if (!checkAdminLogin(user, password)) {
      setError("El correo o la contraseña no son correctos. Revisalos y probá de nuevo.")
      return
    }
    setError("")
    onLogin()
  }

  return (
    <section className="admin-login" aria-labelledby="admin-login-title">
      <p className="public-eyebrow">
        <span />
        Fundación Astur
      </p>
      <h1 id="admin-login-title">Panel de Astur · Verificación</h1>
      <p className="admin-login-intro">
        Ingresá para revisar las actividades que cargan las instituciones antes de que se
        publiquen en NEXAR.
      </p>

      <form className="admin-login-form" onSubmit={submit} noValidate>
        <label className="inst-label" htmlFor="admin-user">
          Correo
        </label>
        <input
          id="admin-user"
          className="inst-input"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          value={user}
          onChange={(event) => setUser(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "admin-login-error" : undefined}
        />

        <label className="inst-label" htmlFor="admin-password">
          Contraseña
        </label>
        <div className="admin-password-row">
          <input
            id="admin-password"
            className="inst-input"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
          autoCapitalize="none"
          autoCorrect="off"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "admin-login-error" : undefined}
          />
          <button
            type="button"
            className="inst-secondary-button"
            aria-pressed={showPassword}
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? "Ocultar" : "Mostrar"}
          </button>
        </div>

        {error && (
          <p className="inst-error" id="admin-login-error" role="alert">
            <span aria-hidden="true">!</span>
            {error}
          </p>
        )}

        <button type="submit" className="inst-primary-button big">
          Ingresar
        </button>
      </form>

      <p className="admin-demo-note">
        <strong>Prototipo:</strong> usuario <code>{ADMIN_DEMO_USER}</code> · contraseña{" "}
        <code>{ADMIN_DEMO_PASSWORD}</code>
      </p>
      <button
        type="button"
        className="inst-secondary-button"
        onClick={() => {
          setUser(ADMIN_DEMO_USER)
          setPassword(ADMIN_DEMO_PASSWORD)
          setError("")
          onLogin()
        }}
      >
        Entrar con los datos de prueba
      </button>
    </section>
  )
}
