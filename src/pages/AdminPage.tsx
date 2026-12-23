import { useCallback, useEffect, useState } from "react"
import AdminActivityCard from "@/components/admin/AdminActivityCard"
import AdminLogin from "@/components/admin/AdminLogin"
import RejectDialog from "@/components/admin/RejectDialog"
import ConfirmDialog from "@/components/institution/ConfirmDialog"
import Toast from "@/components/Toast"
import AdminAccountsSection from "@/components/admin/AdminAccountsSection"
import AdminEnrolleesSection from "@/components/admin/AdminEnrolleesSection"
import {
  type InstitutionActivity,
  type VerificationStatus,
} from "@/lib/institutionActivities"
import {
  ADMIN_DEMO_USER,
  activitiesByStatus,
  approveActivity,
  isAdminLoggedIn,
  rejectActivity,
  setAdminSession,
} from "@/lib/verification"
import "@/styles/institution.css"
import "@/styles/admin.css"

const tabs: { value: VerificationStatus label: string empty: string }[] = [
  {
    value: "pending",
    label: "Pendientes",
    empty: "No hay actividades esperando revisión. ¡Todo al día!",
  },
  {
    value: "approved",
    label: "Aprobadas",
    empty: "Todavía no aprobaste actividades.",
  },
  {
    value: "rejected",
    label: "No aprobadas",
    empty: "No hay actividades no aprobadas.",
  },
]

type Section = "verificacion" | "inscriptos" | "cuentas"

const SECTION_KEY = "nexar:admin-seccion"

const sections: { value: Section label: string icon: string }[] = [
  { value: "verificacion", label: "Verificación de actividades", icon: "✓" },
  { value: "inscriptos", label: "Inscriptos", icon: "👥" },
  { value: "cuentas", label: "Cuentas creadas", icon: "🪪" },
]

function initialSection(): Section {
  try {
    const value = window.sessionStorage.getItem(SECTION_KEY)
    return value === "inscriptos" || value === "cuentas"
      ? value
      : "verificacion"
  } catch {
    return "verificacion"
  }
}

/** Panel de Astur: verificación de actividades, inscriptos y cuentas creadas. */
export default function AdminPage() {
  const [logged, setLogged] = useState(isAdminLoggedIn)
  const [section, setSectionState] = useState<Section>(initialSection)
  const [version, setVersion] = useState(0)
  const [tab, setTab] = useState<VerificationStatus>("pending")
  const [lists, setLists] = useState(activitiesByStatus)
  const [toApprove, setToApprove] = useState<InstitutionActivity | null>(null)
  const [toReject, setToReject] = useState<InstitutionActivity | null>(null)
  const [zoom, setZoom] = useState<{ src: string alt: string } | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const refresh = useCallback(() => {
    setLists(activitiesByStatus())
    setVersion((value) => value + 1)
  }, [])

  function setSection(next: Section) {
    setSectionState(next)
    try {
      window.sessionStorage.setItem(SECTION_KEY, next)
    } catch {
      // sin sessionStorage: solo no se recuerda
    }
    refresh()
    window.scrollTo({ top: 0 })
  }

  useEffect(() => {
    window.scrollTo({ top: 0 })
    // Si una institución carga algo en otra pestaña, se ve sin recargar.
    window.addEventListener("storage", refresh)
    return () => window.removeEventListener("storage", refresh)
  }, [refresh])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4500)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!zoom) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoom(null)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [zoom])

  if (!logged) {
    return (
      <main className="inst-page admin-page">
        <AdminLogin
          onLogin={() => {
            setAdminSession(true)
            refresh()
            setLogged(true)
          }}
        />
      </main>
    )
  }

  const current = tabs.find((item) => item.value === tab) ?? tabs[0]
  const visible = lists[tab]

  return (
    <main className="inst-page admin-page">
      <header className="admin-header">
        <div className="admin-brand">
          <img src="/assets/2787e.svg" alt="" />
          <div>
            <p className="admin-brand-eyebrow">NEXAR · Fundación Astur</p>
            <h1>Panel de Astur</h1>
          </div>
        </div>
        <div className="inst-account">
          <p>
            <span>Sesión iniciada como</span>
            <strong>{ADMIN_DEMO_USER}</strong>
          </p>
          <button
            type="button"
            className="inst-secondary-button"
            onClick={() => {
              setAdminSession(false)
              setLogged(false)
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <div className="admin-layout">
        <nav className="admin-menu" aria-label="Secciones del panel">
          {sections.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-current={section === item.value ? "page" : undefined}
              className={section === item.value ? "selected" : ""}
              onClick={() => setSection(item.value)}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
              {item.value === "verificacion" && lists.pending.length > 0 && (
                <span
                  className="admin-menu-count"
                  aria-label={`${lists.pending.length} pendientes`}
                >
                  {lists.pending.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="admin-content">
          {section === "inscriptos" ? (
            <AdminEnrolleesSection version={version} />
          ) : section === "cuentas" ? (
            <AdminAccountsSection version={version} />
          ) : (
            <>
              <h2 className="admin-section-title">
                Verificación de actividades
              </h2>
              <p className="admin-intro">
                Revisá cada actividad antes de que aparezca en NEXAR: que los
                datos estén completos, que la foto corresponda y que el lugar
                sea accesible. Al aprobarla se publica al instante con el sello
                «Institución verificada por Astur».
              </p>

              <div
                className="inst-filters admin-tabs"
                role="tablist"
                aria-label="Actividades por estado"
              >
                {tabs.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    id={`admin-tab-${item.value}`}
                    aria-selected={tab === item.value}
                    aria-controls="admin-tab-panel"
                    className={
                      tab === item.value
                        ? `inst-filter selected ${item.value}`
                        : `inst-filter ${item.value}`
                    }
                    onClick={() => setTab(item.value)}
                  >
                    {item.label}
                    <span className="inst-filter-count">
                      {lists[item.value].length}
                    </span>
                  </button>
                ))}
              </div>

              <section
                id="admin-tab-panel"
                role="tabpanel"
                aria-labelledby={`admin-tab-${tab}`}
              >
                {visible.length === 0 ? (
                  <div className="inst-empty small admin-empty">
                    <p>{current.empty}</p>
                  </div>
                ) : (
                  <div className="admin-cards">
                    {visible.map((activity) => (
                      <AdminActivityCard
                        key={activity.id}
                        activity={activity}
                        onApprove={() => setToApprove(activity)}
                        onReject={() => setToReject(activity)}
                        onZoom={(src, alt) => setZoom({ src, alt })}
                      />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>

      {toApprove && (
        <ConfirmDialog
          title="¿Aprobar y publicar?"
          message={`«${toApprove.name}» va a aparecer en NEXAR con el sello «Institución verificada por Astur».`}
          confirmLabel="Sí, aprobar y publicar"
          cancelLabel="Volver"
          onCancel={() => setToApprove(null)}
          onConfirm={() => {
            const ok = approveActivity(toApprove.id)
            setToast(
              ok
                ? `Aprobaste «${toApprove.name}». Ya está publicada en NEXAR.`
                : "No pudimos guardar el cambio.",
            )
            setToApprove(null)
            refresh()
          }}
        />
      )}

      {toReject && (
        <RejectDialog
          activityName={toReject.name}
          onCancel={() => setToReject(null)}
          onConfirm={(note) => {
            const ok = rejectActivity(toReject.id, note)
            setToast(
              ok
                ? `«${toReject.name}» no fue aprobada. La institución va a ver el motivo.`
                : "No pudimos guardar el cambio.",
            )
            setToReject(null)
            refresh()
          }}
        />
      )}

      {zoom && (
        <div className="inst-overlay admin-zoom" onClick={() => setZoom(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={zoom.alt}
            onClick={(event) => event.stopPropagation()}
          >
            <img src={zoom.src} alt={zoom.alt} referrerPolicy="no-referrer" />
            <button
              type="button"
              className="inst-primary-button"
              onClick={() => setZoom(null)}
              autoFocus
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {toast && <Toast message={toast} />}
    </main>
  )
}
