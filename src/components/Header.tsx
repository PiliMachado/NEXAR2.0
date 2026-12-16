import { useEffect, useRef, useState } from "react"
import nexarIsotype from "@/imports/Logotipo_infinito_en_tonos_azules.png"
import { type AccountType } from "@/lib/storage"
import { type Screen } from "@/types"

export default function Header({
  screen,
  onNavigate,
  accountActive,
  accountType,
  onAccount,
}: {
  screen: Screen
  onNavigate: (screen: Screen) => void
  accountActive: boolean
  /** Con cuenta de institución, el acceso de cuenta lleva al panel. */
  accountType?: AccountType
  onAccount: () => void
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!mobileMenuOpen) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      setMobileMenuOpen(false)
      toggleRef.current?.focus()
    }
    document.addEventListener("keydown", closeOnEscape)
    return () => document.removeEventListener("keydown", closeOnEscape)
  }, [mobileMenuOpen])

  // Cerrar el menú si cambia la pantalla (atrás del navegador, chips, etc.).
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [screen])
  useEffect(() => {
    const close = () => setMobileMenuOpen(false)
    window.addEventListener("hashchange", close)
    return () => window.removeEventListener("hashchange", close)
  }, [])

  // Cerrar el menú al tocar fuera de él.
  useEffect(() => {
    if (!mobileMenuOpen) return
    function closeOnOutside(event: PointerEvent) {
      const target = event.target as Node
      const nav = document.getElementById("main-navigation")
      if (nav?.contains(target) || toggleRef.current?.contains(target)) return
      setMobileMenuOpen(false)
    }
    document.addEventListener("pointerdown", closeOnOutside)
    return () => document.removeEventListener("pointerdown", closeOnOutside)
  }, [mobileMenuOpen])

  // Con cuenta de institución el menú muestra su panel y sus datos.
  const isInstitution = accountActive && accountType === "institution"

  function handleNavigate(next: Screen) {
    setMobileMenuOpen(false)
    onNavigate(next)
  }

  return (
    <header className="site-header">
      <button
        className="brand"
        onClick={() => handleNavigate(isInstitution ? "institution" : "home")}
        aria-label={isInstitution ? "Ir al panel de mi institución" : "Ir al inicio"}
      >
        <img src={nexarIsotype} alt="" />
        <span>NEXAR</span>
      </button>
      <button
        ref={toggleRef}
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
        {isInstitution ? (
          <>
            <button
              className={screen === "institution" ? "active" : ""}
              aria-current={screen === "institution" ? "page" : undefined}
              onClick={() => handleNavigate("institution")}
            >
              Inicio
            </button>
            <button
              className={screen === "institutionData" ? "active" : ""}
              aria-current={screen === "institutionData" ? "page" : undefined}
              onClick={() => handleNavigate("institutionData")}
            >
              Datos
            </button>
          </>
        ) : (
          <>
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
              Cómo funciona
            </button>
            <button
              className={screen === "about" ? "active" : ""}
              onClick={() => handleNavigate("about")}
            >
              Sobre Astur
            </button>
          </>
        )}
        <button
          className={screen === "contact" ? "active" : ""}
          onClick={() => handleNavigate("contact")}
        >
          Contacto
        </button>
        <button
          className={
            screen === "profile" || (!isInstitution && screen === "institution")
              ? "nav-account active"
              : "nav-account"
          }
          onClick={() => {
            // Institución: "Mi institución" abre sus datos y contraseña (el panel ya es "Inicio").
            if (isInstitution) {
              handleNavigate("profile")
              return
            }
            // En celular el menú se cierra: el foco pasa al botón del menú para volver ahí al cerrar el registro.
            if (mobileMenuOpen) toggleRef.current?.focus()
            setMobileMenuOpen(false)
            onAccount()
          }}
        >
          <span className="account-signup-icon">
            <img src="/assets/06909.svg" alt="" />
          </span>
          {!accountActive
            ? "Crear cuenta"
            : accountType === "institution"
              ? "Mi institución"
              : "Cuenta"}
        </button>
      </nav>
    </header>
  )
}
