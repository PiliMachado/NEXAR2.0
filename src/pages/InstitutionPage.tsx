import { useEffect, useMemo, useRef, useState } from "react"
import { type CatalogActivity } from "@/catalog"
import ActivityWizard from "@/components/institution/ActivityWizard"
import ConfirmDialog from "@/components/institution/ConfirmDialog"
import InstitutionActivityStrip from "@/components/institution/InstitutionActivityStrip"
import { goToPublicActivity } from "@/components/institution/institutionLinks"
import PublicBackButton from "@/components/PublicBackButton"
import { activityCapacity, onEnrollmentsChange } from "@/lib/enrollments"
import {
  deleteInstitutionActivity,
  institutionDisplayName,
  institutionVenues,
  loadInstitutionActivities,
  type ActivityKind,
  type InstitutionActivity,
} from "@/lib/institutionActivities"
import "@/styles/institution.css"

type InstitutionPageProps = {
  institutionName: string
  /** Usuario de NEXAR con el que entró la institución (p. ej. fundacionastur@nexar.com). */
  nexarUser?: string
  /** Ya no se usa: "Ver actividad" lleva al listado con la actividad resaltada. */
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

const emptyByKind: Record<ActivityKind, string> = {
  course: "Todavía no cargaste cursos.",
  single: "Todavía no cargaste charlas ni actividades de un solo día.",
  ongoing: "Todavía no cargaste actividades de todo el año.",
}

type Notice = { message: string; activity?: InstitutionActivity }

export default function InstitutionPage({
  institutionName,
  nexarUser,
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
  const [notice, setNotice] = useState<Notice | null>(null)
  /** Actividad recién publicada o editada: se resalta un momento. */
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const [highlightLabel, setHighlightLabel] = useState("Recién publicada")
  const highlightRef = useRef<HTMLElement>(null)
  // Cambia cuando alguien se anota: vuelve a calcular los contadores.
  const [, setEnrollmentsVersion] = useState(0)

  const displayName = institutionDisplayName(institutionName)
  const venues = useMemo(() => institutionVenues(institutionName), [institutionName, activities])

  useEffect(() => {
    setActivities(loadInstitutionActivities(institutionName))
  }, [institutionName])

  useEffect(() => {
    if (mode === "panel") window.scrollTo({ top: 0 })
  }, [mode])

  useEffect(() => {
    const bump = () => setEnrollmentsVersion((value) => value + 1)
    const stop = onEnrollmentsChange(bump)
    window.addEventListener("storage", bump)
    return () => {
      stop()
      window.removeEventListener("storage", bump)
    }
  }, [])

  useEffect(() => {
    if (!highlightId || mode !== "panel") return
    const element = highlightRef.current
    if (element && element.getBoundingClientRect().top > window.innerHeight * 0.6) {
      element.scrollIntoView({ block: "center" })
    }
    const timer = window.setTimeout(() => setHighlightId(null), 6000)
    return () => window.clearTimeout(timer)
  }, [highlightId, mode])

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
    goToPublicActivity(activity)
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
            setHighlightId(activity.id)
            setHighlightLabel(wasEditing ? "Cambios guardados" : "Recién publicada")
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
        <div className="inst-heading-actions">
          {activities.length > 0 && (
            <a className="inst-secondary-button big" href="#/institucion/datos">
              Ver datos
            </a>
          )}
          <button type="button" className="inst-primary-button big inst-new-button" onClick={() => openForm()}>
            <span aria-hidden="true">+</span> Cargar nueva actividad
          </button>
        </div>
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
            <div className="inst-strips">
              {visible.map((activity) => (
                <InstitutionActivityStrip
                  key={activity.id}
                  ref={activity.id === highlightId ? highlightRef : undefined}
                  activity={activity}
                  capacity={activityCapacity(activity)}
                  highlighted={activity.id === highlightId}
                  highlightLabel={highlightLabel}
                  onView={() => view(activity)}
                  onEdit={() => openForm(activity)}
                  onDelete={() => setToDelete(activity)}
                />
              ))}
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

    </main>
  )
}
