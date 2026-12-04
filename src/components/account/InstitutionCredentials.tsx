import { useEffect, useRef, useState } from "react"
import { type RegisteredInstitution } from "@/lib/storage"

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Sin permiso de portapapeles: copia con un campo temporal.
    const input = document.createElement("textarea")
    input.value = text
    input.setAttribute("readonly", "")
    input.style.position = "fixed"
    input.style.opacity = "0"
    document.body.appendChild(input)
    input.select()
    const ok = document.execCommand("copy")
    input.remove()
    return ok
  }
}

function CredentialRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  return (
    <div className="account-credential">
      <div>
        <span>{label}</span>
        <code>
          {/* Si no entra en una línea, corta antes de la @ y no a mitad de palabra. */}
          {value.includes("@") ? (
            <>
              {value.split("@")[0]}
              <wbr />@{value.split("@")[1]}
            </>
          ) : (
            value
          )}
        </code>
      </div>
      <button
        type="button"
        className="account-copy-button"
        aria-label={copied ? `${label} copiado` : `Copiar ${label.toLowerCase()}`}
        onClick={async () => {
          if (await copyText(value)) {
            setCopied(true)
            if (timer.current) window.clearTimeout(timer.current)
            timer.current = window.setTimeout(() => setCopied(false), 2500)
          }
        }}
      >
        {copied ? "✓ Copiado" : "Copiar"}
      </button>
    </div>
  )
}

/** Confirmación de la cuenta de institución con usuario y contraseña provisoria. */
export default function InstitutionCredentials({
  institution,
}: {
  institution: RegisteredInstitution
}) {
  return (
    <div className="account-credentials">
      <p className="registration-intro">
        Te mandamos un mail a <strong>{institution.email}</strong> con los datos
        para ingresar. Creamos el usuario NEXAR de{" "}
        <strong>{institution.institutionName}</strong> y una contraseña
        provisoria, que después podés cambiar desde el perfil.
      </p>
      <div className="account-credential-box">
        <CredentialRow label="Usuario" value={institution.nexarUser} />
        <CredentialRow
          label="Contraseña provisoria"
          value={institution.password}
        />
      </div>
      <p className="account-note">En la versión final esto llega por mail.</p>
    </div>
  )
}
