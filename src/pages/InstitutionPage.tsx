import { useEffect, useMemo, useState } from "react"
import { type CatalogActivity } from "@/catalog"
import ActivityWizard from "@/components/institution/ActivityWizard"
import ConfirmDialog from "@/components/institution/ConfirmDialog"
import InstitutionActivityCard from "@/components/institution/InstitutionActivityCard"
import PublicBackButton from "@/components/PublicBackButton"
import {
  buildDateRangeText,
  deleteInstitutionActivity,
  institutionDisplayName,
  institutionVenues,
  loadInstitutionActivities,
  toCatalogActivity,
  type ActivityKind,
  type InstitutionActivity,
} from "@/lib/institutionActivities"
import "@/styles/institution.css"

type InstitutionPageProps = {
  institutionName: string
  /** Usuario de NEXAR con el que entró la institución (p. ej. fundacionastur@nexar.com). */
  nexarUser?: string
  onViewActivity?: (activity: CatalogActivity) => void
  onBack?: () => void
  onLogout?: () => void
  /** Abre el perfil de la institución (datos y cambio de contraseña). */
  onOpenProfile?: () => void
}

type KindFilter = "all" | ActivityKind

const kindFilters: { value: KindFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "course", label: "Cursos" },
  { value: "single", label: "Charlas (un solo día)" },
  { value: "ongoing", label: "Todo el año" },
]

const kindNames: Record<ActivityKind, string> = {
  course: "Curso",
  single: "Un solo día",
  ongoing: "Todo el año",
}

const emptyByKind: Record<ActivityKind, string> = {
  course: "Todavía no cargaste cursos.",
  single: "Todavía no cargaste charlas ni actividades de un solo día.",
  ongoing: "Todavía no cargaste actividades de todo el año.",
}

type Notice = { message: string; activity?: InstitutionActivity }

export default function InstitutionPage({
  institutionName,
  nexarUser,
  onViewActivity,
  onBack,
  onLogout,
  onOpenProfile,
}: InstitutionPageProps) {
  const [activities, setActivities] = useState<InstitutionActivity[]>(() =>
    loadInstitutionActivities(institutionName),
  )
  const [mode, setMode] = useState<"panel" | "form">("panel")
  const [editing, setEditing] = useState<InstitutionActivity | undefined>()
  const [filter, setFilter] = useState<KindFilter>("all")
  const [toDelete, setToDelete] = useState<InstitutionActivity | null>(null)
  const [viewing, setViewing] = useState<InstitutionActivity | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  const displayName = institutionDisplayName(institutionName)
  const venues = useMemo(() => institutionVenues(institutionName), [institutionName, activities])

  useEffect(() => {
    setActivities(loadInstitutionActivities(institutionName))
  }, [institutionName])

  useEffect(() => {
    if (mode === "panel") window.scrollTo({ top: 0 })
  }, [mode])

  const counts = useMemo(() => {
    const result: Record<KindFilter, number> = { all: activities.length, course: 0, single: 0, ongoing: 0 }
    activities.forEach((activity) => {
      if (activity.details.kind) result[activity.details.kind] += 1
    })
    return result
  }, [activities])

  const visible =
    filter === "all" ? activities : activities.filter((activity) => activity.details.kind === filter)

  function refresh() {
    setActivities(loadInstitutionActivities(institutionName))
  }

  function openForm(activity?: InstitutionActivity) {
    setEditing(activity)
    setNotice(null)
    setMode("form")
  }

  function view(activity: InstitutionActivity) {
    if (onViewActivity) onViewActivity(toCatalogActivity(activity))
    else setViewing(activity)
  }

  if (mode === "form") {
    return (
      <main className="inst-page">
        <ActivityWizard
          key={editing?.id ?? "new"}
          institutionName={institutionName}
          editing={editing}
          venues={venues}
          onCancel={() => setMode("panel")}
          onSaved={(activity, wasEditing) => {
            refresh()
            setFilter("all")
            setNotice({
              message: wasEditing
                ? `Guardaste los cambios de «${activity.name}».`
                : `¡Listo! Publicaste «${activity.name}». Ya aparece en el directorio de NEXAR.`,
              activity,
            })
            setMode("panel")
          }}
        />
      </main>
    )
  }

  return (
    <main className="inst-page">
      <div className="inst-panel-top">
        {onBack ? <PublicBackButton onBack={onBack} /> : <span />}
        {(nexarUser || onLogout) && (
          <div className="inst-account">
            {nexarUser && (
              <p>
                <span>Sesión iniciada como</span>
                <strong>{nexarUser}</strong>
              </p>
            )}
            {onOpenProfile && (
              <button type="button" className="inst-secondary-button" onClick={onOpenProfile}>
                Mis datos y contraseña
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                className="inst-secondary-button"
                onClick={() => {
                  if (
                    window.confirm(
                      "¿Querés cerrar sesión? Podés volver a ingresar con tu usuario y contraseña.",
                    )
                  )
                    onLogout()
                }}
              >
                Cerrar sesión
              </button>
            )}
          </div>
        )}
      </div>

      <header className="inst-panel-heading">
        <div>
          <p className="public-eyebrow">
            <span />
            Panel de institución
          </p>
          <h1>Panel de {displayName}</h1>
          <p className="inst-panel-summary">
            {activities.length === 0
              ? "Todavía no publicaste actividades."
              : `Tenés ${activities.length} ${
                  activities.length === 1 ? "actividad publicada" : "actividades publicadas"
                } en NEXAR.`}{" "}
            Lo que cargás se publica al instante.
          </p>
        </div>
        <button type="button" className="inst-primary-button big inst-new-button" onClick={() => openForm()}>
          <span aria-hidden="true">+</span> Cargar nueva actividad
        </button>
      </header>

      {notice && (
        <div className="inst-notice" role="status">
          <span className="toast-check" aria-hidden="true">
            ✓
          </span>
          <p>{notice.message}</p>
          <div className="inst-notice-actions">
            {notice.activity && activities.some((item) => item.id === notice.activity?.id) && (
              <button type="button" className="inst-secondary-button" onClick={() => view(notice.activity!)}>
                Ver actividad
              </button>
            )}
            <button type="button" className="inst-link-button" onClick={() => setNotice(null)}>
              Cerrar aviso
            </button>
          </div>
        </div>
      )}

      {activities.length === 0 ? (
        <section className="inst-empty" aria-labelledby="inst-empty-title">
          <div className="inst-empty-icon" aria-hidden="true">
            <img src="/assets/calendar-range.svg" alt="" />
          </div>
          <h2 id="inst-empty-title">Cargá tu primera actividad</h2>
          <p>
            Son 6 pasos cortos y casi todo se elige tocando botones. Cuando la publiques, la
            van a poder encontrar las personas que buscan actividades en NEXAR.
          </p>
          <button type="button" className="inst-primary-button big" onClick={() => openForm()}>
            <span aria-hidden="true">+</span> Cargar mi primera actividad
          </button>
        </section>
      ) : (
        <section className="inst-list" aria-labelledby="inst-list-title">
          <h2 id="inst-list-title" className="inst-list-title">
            Tus actividades
          </h2>
          <div className="inst-filters" role="group" aria-label="Ver actividades por tipo">
            {kindFilters.map((item) => (
              <button
                key={item.value}
                type="button"
                className={filter === item.value ? "inst-filter selected" : "inst-filter"}
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
              >
                {item.label}
                <span className="inst-filter-count">{counts[item.value]}</span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="inst-empty small">
              <p>{filter !== "all" && emptyByKind[filter]}</p>
              <button type="button" className="inst-secondary-button" onClick={() => openForm()}>
                <span aria-hidden="true">+</span> Cargar una actividad
              </button>
            </div>
          ) : (
            <div className="inst-grid">
              {visible.map((activity) => {
                const range = buildDateRangeText(activity.details)
                const { details } = activity
                return (
                  <InstitutionActivityCard
                    key={activity.id}
                    activity={activity}
                    meta={
                      <>
                        {details.kind && <span className="inst-kind-tag">{kindNames[details.kind]}</span>}
                        {range && details.kind === "course" && <span>{range.replace(" / ", " al ")}</span>}
                        {details.spotsMode && (
                          <span>
                            {details.spotsMode === "unlimited" ? "Cupos sin límite" : `${details.spots} cupos`}
                          </span>
                        )}
                      </>
                    }
                    actions={
                      <>
                        <button type="button" onClick={() => view(activity)}>
                          Ver
                        </button>
                        <button type="button" onClick={() => openForm(activity)}>
                          Editar
                        </button>
                        <button type="button" className="danger" onClick={() => setToDelete(activity)}>
                          Eliminar
                        </button>
                      </>
                    }
                  />
                )
              })}
            </div>
          )}
        </section>
      )}

      {toDelete && (
        <ConfirmDialog
          title="¿Eliminar esta actividad?"
          message={`«${toDelete.name}» deja de aparecer en NEXAR. Esto no se puede deshacer.`}
          confirmLabel="Sí, eliminar"
          cancelLabel="No, dejarla"
          danger
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            deleteInstitutionActivity(toDelete.id)
            setNotice({ message: `Eliminaste «${toDelete.name}».` })
            setToDelete(null)
            refresh()
          }}
        />
      )}

      {viewing && (
        <div className="inst-overlay" onClick={() => setViewing(null)}>
          <div
            className="inst-dialog wide"
            role="dialog"
            aria-modal="true"
            aria-label={`Así se ve «${viewing.name}» en NEXAR`}
            onClick={(event) => event.stopPropagation()}
          >
            <h2>Así se ve en NEXAR</h2>
            <InstitutionActivityCard activity={viewing} preview />
            {viewing.details.description && (
              <p className="inst-preview-description">{viewing.details.description}</p>
            )}
            <div className="inst-dialog-actions">
              <button
                type="button"
                className="inst-primary-button"
                autoFocus
                onClick={() => setViewing(null)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
