import { useState } from "react"
import { type AccountType } from "@/lib/storage"
import useDialog from "@/lib/useDialog"
import "@/styles/accounts.css"

const CONFIRM_WORD = "ELIMINAR"

const whatGetsDeleted: Record<AccountType, string[]> = {
  senior: [
    "Tus datos: nombre, correo, celular y contraseña.",
    "Tus actividades guardadas y tus intereses.",
    "No vas a poder volver a ingresar con este correo.",
  ],
  moderator: [
    "Tus datos: nombre, correo, celular y contraseña.",
    "Las personas que acompañás, con sus preferencias y guardadas.",
    "Las inscripciones que hiciste a nombre de esas personas.",
    "No vas a poder volver a ingresar con este correo.",
  ],
  institution: [
    "Los datos de la institución, el usuario @nexar.com y la contraseña.",
    "Todas las actividades que publicaste: dejan de verse en NEXAR.",
    "Las inscripciones de las personas a esas actividades.",
  ],
}

function DeleteAccountDialog({
  type,
  onClose,
  onConfirm,
}: {
  type: AccountType
  onClose: () => void
  onConfirm: () => void
}) {
  const dialogRef = useDialog<HTMLFormElement>(onClose)
  const [text, setText] = useState("")
  const [error, setError] = useState("")

  return (
    <div
      className="registration-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-text"
    >
      <form
        ref={dialogRef}
        className="registration-modal account-registration account-delete-dialog"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (text.trim().toUpperCase() !== CONFIRM_WORD) {
            setError(`Para confirmar, escribí ${CONFIRM_WORD} en mayúsculas.`)
            document.getElementById("delete-account-confirm")?.focus()
            return
          }
          onConfirm()
        }}
      >
        <div className="account-registration-body">
          <button
            type="button"
            className="registration-close"
            onClick={onClose}
            aria-label="Cerrar sin eliminar"
          >
            ×
          </button>
          <div className="account-delete-heading">
            <small>ELIMINAR CUENTA</small>
            <h2 id="delete-account-title">
              {type === "institution"
                ? "¿Querés eliminar la cuenta de la institución?"
                : "¿Querés eliminar tu cuenta?"}
            </h2>
          </div>
          <div id="delete-account-text" className="account-delete-text">
            <p>Esto no se puede deshacer. Se borra:</p>
            <ul>
              {whatGetsDeleted[type].map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="registration-fields">
            <label>
              Para confirmar, escribí {CONFIRM_WORD}
              <input
                id="delete-account-confirm"
                data-autofocus
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={text}
                onChange={(event) => {
                  setText(event.target.value)
                  setError("")
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "delete-account-error" : undefined}
              />
              {error && (
                <span
                  className="registration-field-error"
                  id="delete-account-error"
                  role="alert"
                >
                  {error}
                </span>
              )}
            </label>
          </div>
        </div>
        <div className="account-registration-footer">
          <div className="account-step-nav">
            <button type="button" className="account-step-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="registration-submit account-delete-submit">
              Eliminar mi cuenta
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

/** Sección al final del perfil para borrar la cuenta (los 3 tipos). */
export default function DeleteAccountSection({
  type,
  onDelete,
}: {
  type: AccountType
  onDelete: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <section className="about-card account-delete-card" aria-labelledby="delete-account-section">
      <div className="about-title">
        <h2 id="delete-account-section">Eliminar mi cuenta</h2>
      </div>
      <p>
        {type === "institution"
          ? "Si la institución ya no va a usar NEXAR, podés borrar la cuenta y sus actividades publicadas."
          : "Si ya no querés usar NEXAR, podés borrar tu cuenta y todo lo que guardaste."}{" "}
        Antes te vamos a pedir que lo confirmes.
      </p>
      <button type="button" className="account-delete-button" onClick={() => setOpen(true)}>
        Eliminar mi cuenta
      </button>
      {open && (
        <DeleteAccountDialog
          type={type}
          onClose={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false)
            onDelete()
          }}
        />
      )}
    </section>
  )
}
