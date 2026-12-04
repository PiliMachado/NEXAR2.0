import { useState } from "react"
import nexarIsotype from "@/imports/Logotipo_infinito_en_tonos_azules.png"
import { type Screen } from "@/types"

export default function Header({
  screen,
  onNavigate,
  accountActive,
  onAccount,
}: {
  screen: Screen
  onNavigate: (screen: Screen) => void
  accountActive: boolean
  onAccount: () => void
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  function handleNavigate(next: Screen) {
    setMobileMenuOpen(false)
    onNavigate(next)
  }

  return (
    <header className="site-header">
      <button
        className="brand"
        onClick={() => handleNavigate("home")}
        aria-label="Ir al inicio"
      >
        <img src={nexarIsotype} alt="" />
        <span>NEXAR</span>
      </button>
      <button
        className={mobileMenuOpen ? "nav-menu-toggle open" : "nav-menu-toggle"}
        onClick={() => setMobileMenuOpen((current) => !current)}
        aria-expanded={mobileMenuOpen}
        aria-controls="main-navigation"
        aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
      >
        <span />
        <span />
        <span />
      </button>
      <nav
        id="main-navigation"
        className={mobileMenuOpen ? "mobile-open" : ""}
        aria-label="Navegación principal"
      >
        <button
          className={screen === "home" ? "active" : ""}
          onClick={() => handleNavigate("home")}
        >
          Inicio
        </button>
        <button
          className={screen === "how" ? "active" : ""}
          onClick={() => handleNavigate("how")}
        >
          Como Funciona
        </button>
        <button
          className={screen === "about" ? "active" : ""}
          onClick={() => handleNavigate("about")}
        >
          Sobre Astur
        </button>
        <button
          className={screen === "contact" ? "active" : ""}
          onClick={() => handleNavigate("contact")}
        >
          Contacto
        </button>
        <button
          className={
            screen === "profile" ? "nav-account active" : "nav-account"
          }
          onClick={() => {
            setMobileMenuOpen(false)
            onAccount()
          }}
        >
          <span className={accountActive ? "account-avatar" : "account-signup-icon"}>
            <img
              src={accountActive ? "/assets/38fc2.png" : "/assets/06909.svg"}
              alt=""
            />
          </span>
          {accountActive ? "Cuenta" : "Crear cuenta"}
        </button>
      </nav>
    </header>
  )
}
