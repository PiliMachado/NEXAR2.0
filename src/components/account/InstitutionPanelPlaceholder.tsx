import { ArrowRightIcon } from "@/components/icons"
import { type StoredAccount } from "@/lib/storage"
import "@/styles/accounts.css"

/**
 * Lugar reservado para el "Panel de institución" (#/institucion).
 * Se reemplaza por src/pages/InstitutionPage.tsx al integrar.
 */
export default function InstitutionPanelPlaceholder({
  account,
  onProfile,
  onCreateAccount,
  onBack,
}: {
  account: StoredAccount | null
  onProfile: () => void
  onCreateAccount: () => void
  onBack: () => void
}) {
  const isInstitution = account?.active && account.type === "institution"
  const institutionName = isInstitution
    ? account.institutionName || account.name
    : null

  return (
    <main className="profile-page institution-placeholder">
      <div className="profile-topline">
        <button className="back-button" onClick={onBack}>
          ←&nbsp;&nbsp; Volver
        </button>
        <span>PANEL DE INSTITUCIÓN</span>
      </div>
      <div className="profile-heading">
        <div>
          <h1>Panel de institución</h1>
          <p>
            {institutionName
              ? `Acá vas a gestionar las actividades de ${institutionName}.`
              : "Para usar el panel necesitás una cuenta de institución."}
          </p>
        </div>
      </div>
      <section className="about-card">
        <div className="about-title">
          <h2>{institutionName ?? "Todavía no tenés una cuenta de institución"}</h2>
        </div>
        <p>
          {institutionName
            ? "El panel está en construcción. Mientras tanto podés ver los datos de tu institución en tu perfil."
            : "Creá la cuenta de tu institución desde “Crear cuenta” y elegí la opción Institución."}
        </p>
        <button
          type="button"
          className="account-panel-button"
          onClick={institutionName ? onProfile : onCreateAccount}
        >
          {institutionName ? "Ver perfil de la institución" : "Crear cuenta"}
          <ArrowRightIcon />
        </button>
      </section>
    </main>
  )
}
