import { useState } from "react"
import {
  firstName,
  normalizeNexarUser,
  requestPasswordReset,
  type ResetRequest,
} from "@/lib/storage"
import "@/styles/accounts.css"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/

function resetLink(token: string) {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#/recuperar/${token}`
}

/**
 * "Olvidé mi contraseña" dentro del registro (Ingresar). Va dentro del
 * <form> del registro, así que no usa un <form> propio: Enter en el campo
 * pide el link.
 */
export default function ForgotPasswordPanel({
  kind,
  initialValue = "",
  onBack,
}: {
  kind: "person" | "institution"
  initialValue?: string
  onBack: () => void
}) {
  const isInstitution = kind === "institution"
  const [value, setValue] = useState(initialValue)
  const [error, setError] = useState("")
  /** undefined = todavía no pidió; null = no hay cuenta (mensaje neutro). */
  const [result, setResult] = useState<ResetRequest | null | undefined>(undefined)

  function send() {
    const text = value.trim()
    if (isInstitution ? !normalizeNexarUser(text) : !emailPattern.test(text)) {
      setError(
        isInstitution
          ? "Escribí tu usuario, por ejemplo fundacionastur@nexar.com."
          : "Escribí el correo con el que creaste tu cuenta, como nombre@correo.com.",
      )
      document.getElementById("forgot-identifier")?.focus()
      return
    }
    setError("")
    setResult(requestPasswordReset(text, kind))
    window.setTimeout(() => document.getElementById("forgot-result")?.focus(), 0)
  }

  return (
    <div className="account-forgot">
      <button type="button" className="account-step-back" onClick={onBack}>
        ← Volver a ingresar
      </button>
      <h3 className="account-step-heading" id="forgot-heading" tabIndex={-1}>
        Recuperar la contraseña
      </h3>
      {result === undefined ? (
        <>
          <p className="account-notice account-notice-plain">
            {isInstitution
              ? "Escribí tu usuario @nexar.com. Te mandamos un mail y un WhatsApp al contacto de la institución con un link para elegir una contraseña nueva."
              : "Escribí el correo con el que creaste tu cuenta. Te mandamos un mail y un WhatsApp con un link para elegir una contraseña nueva."}
          </p>
          <div className="registration-fields">
          <label>
            {isInstitution ? "Usuario" : "Correo electrónico"}
            <input
              id="forgot-identifier"
              type={isInstitution ? "text" : "email"}
              autoComplete={isInstitution ? "username" : "email"}
              autoCapitalize="none"
              spellCheck={false}
              placeholder={isInstitution ? "Ej.: fundacionastur@nexar.com" : "nombre@correo.com"}
              value={value}
              onChange={(event) => {
                setValue(event.target.value)
                setError("")
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  send()
                }
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "forgot-identifier-error" : undefined}
            />
            {error && (
              <span className="registration-field-error" id="forgot-identifier-error" role="alert">
                {error}
              </span>
            )}
          </label>
          </div>
          <button type="button" className="account-panel-button account-forgot-send" onClick={send}>
            Enviarme el link
          </button>
        </>
      ) : (
        <div className="account-forgot-result" id="forgot-result" tabIndex={-1} role="status">
          {result ? (
            <>
              <p className="account-success account-forgot-sent">
                ✓ Te enviamos un mail a <strong>{result.maskedEmail}</strong>
                {result.maskedPhone && (
                  <>
                    {" "}y un WhatsApp al <strong>{result.maskedPhone}</strong>
                  </>
                )}{" "}
                con un link para elegir una contraseña nueva. El link vence en 1 hora.
              </p>
              <div className="account-whatsapp" aria-label="Así se ve el WhatsApp que llega (simulado)">
                <span className="account-whatsapp-label">Así se ve el WhatsApp que llega (simulado)</span>
                <div className="account-whatsapp-chat">
                  <div className="account-whatsapp-bubble">
                    <strong>NEXAR</strong>
                    <p>
                      Hola, {firstName(result.name)}. Pediste cambiar tu contraseña de NEXAR.
                      Tocá este link para elegir una nueva (vence en 1 hora):
                    </p>
                    <span className="account-whatsapp-link">{resetLink(result.token)}</span>
                    <p>Si no fuiste vos, no hagas nada: tu contraseña sigue igual.</p>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="account-panel-button"
                onClick={() => {
                  window.location.hash = `#/recuperar/${result.token}`
                }}
              >
                Abrir el link (prototipo)
              </button>
              <p className="account-note">
                En la versión final el mail llega de verdad (Firebase) y el WhatsApp es un
                mensaje real.
              </p>
            </>
          ) : (
            <p className="account-notice account-notice-plain">
              {isInstitution
                ? "Si hay una cuenta con ese usuario, te enviamos un mail y un WhatsApp al contacto de la institución con un link para elegir una contraseña nueva."
                : "Si hay una cuenta con ese correo, te enviamos un mail y un WhatsApp con un link para elegir una contraseña nueva."}{" "}
              Revisá también la carpeta de correo no deseado.
            </p>
          )}
          <button
            type="button"
            className="account-link-button account-forgot-retry"
            onClick={() => setResult(undefined)}
          >
            Escribir otro {isInstitution ? "usuario" : "correo"}
          </button>
        </div>
      )}
    </div>
  )
}
