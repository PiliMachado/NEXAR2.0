import { askConfirm } from "@/components/ConfirmDialog"
import { useEffect, useMemo, useRef, useState } from "react"
import { type CatalogActivity } from "@/catalog"
import ActivityWizard from "@/components/institution/ActivityWizard"
import AttendanceDialog from "@/components/community/AttendanceDialog"
import ConfirmDialog from "@/components/institution/ConfirmDialog"
import InstitutionActivityCard from "@/components/institution/InstitutionActivityCard"
import InstitutionActivityStrip, { StatusTag } from "@/components/institution/InstitutionActivityStrip"
import { goToPublicActivity } from "@/components/institution/institutionLinks"
import PublicBackButton from "@/components/PublicBackButton"
import { activityCapacity, onEnrollmentsChange } from "@/lib/enrollments"
import {
  activityStatus,
  buildDateRangeText,
  deleteInstitutionActivity,
  institutionDisplayName,
  institutionVenues,
  loadInstitutionActivities,
  type ActivityKind,
  toCatalogActivity,
  type InstitutionActivity,
} from "@/lib/institutionActivities"
import { deleteMedia } from "@/lib/verification"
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
  const [highlightLabel, setHighlightLabel] = useState("Recién enviada")
  const [previewing, setPreviewing] = useState<InstitutionActivity | null>(null)
  const [attendanceFor, setAttendanceFor] = useState<InstitutionActivity | null>(null)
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
    const bump = () => {
      setEnrollmentsVersion((value) => value + 1)
      // Astur pudo aprobar o rechazar en otra pestaña.
      setActivities(loadInstitutionActivities(institutionName))
    }
    const stop = onEnrollmentsChange(bump)
    window.addEventListener("storage", bump)
    return () => {
      stop()
      window.removeEventListener("storage", bump)
    }
  }, [institutionName])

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

  useEffect(() => {
    if (!previewing) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreviewing(null)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [previewing])

  const statusCounts = useMemo(() => {
    const result = { pending: 0, approved: 0, rejected: 0 }
    activities.forEach((activity) => {
      result[activityStatus(activity)] += 1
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
            const pending = activityStatus(activity) === "pending"
            setHighlightLabel(wasEditing && !pending ? "Cambios guardados" : "Recién enviada")
            setNotice({
              message: !pending
                ? `Guardaste los cambios de «${activity.name}».`
                : wasEditing
                  ? `Guardaste los cambios de «${activity.name}» y la reenviamos a Astur para verificarla. Te avisamos cuando esté publicada.`
                  : `¡Listo! Cargaste «${activity.name}». La enviamos a Astur para verificarla. Te avisamos cuando esté publicada.`,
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
                  void askConfirm({
                    label: "CERRAR SESIÓN",
                    title: "¿Querés cerrar sesión?",
                    text: "Podés volver a ingresar cuando quieras con tu usuario y contraseña.",
                    confirm: "Cerrar sesión",
                    cancel: "Seguir en el panel",
                  }).then((yes) => {
                    if (yes) onLogout()
                  })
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
              ? "Todavía no cargaste actividades."
              : `Tenés ${statusCounts.approved} ${
                  statusCounts.approved === 1 ? "actividad publicada" : "actividades publicadas"
                } en NEXAR.`}{" "}
            Antes de publicarse, Astur verifica cada actividad.
          </p>
          {(statusCounts.pending > 0 || statusCounts.rejected > 0) && (
            <div className="inst-status-summary">
              {statusCounts.pending > 0 && (
                <p>
                  <StatusTag status="pending" />
                  <span>
                    {statusCounts.pending === 1
                      ? "1 actividad esperando revisión"
                      : `${statusCounts.pending} actividades esperando revisión`}
                  </span>
                </p>
              )}
              {statusCounts.rejected > 0 && (
                <p>
                  <StatusTag status="rejected" />
                  <span>
                    {statusCounts.rejected === 1
                      ? "1 actividad para corregir"
                      : `${statusCounts.rejected} actividades para corregir`}
                  </span>
                </p>
              )}
            </div>
          )}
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
            {notice.activity && activities.some((item) => item.id === notice.activity?.id) &&
              (activityStatus(notice.activity) === "approved" ? (
                <button type="button" className="inst-secondary-button" onClick={() => view(notice.activity!)}>
                  Ver actividad
                </button>
              ) : (
                <button
                  type="button"
                  className="inst-secondary-button"
                  onClick={() => setPreviewing(notice.activity!)}
                >
                  Vista previa
                </button>
              ))}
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
            Son 6 pasos cortos y casi todo se elige tocando botones. Cuando Astur la verifique,
            la van a poder encontrar las personas que buscan actividades en NEXAR.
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
                  onPreview={() => setPreviewing(activity)}
                  onAttendance={() => setAttendanceFor(activity)}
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
          message={
            activityStatus(toDelete) === "approved"
              ? `«${toDelete.name}» deja de aparecer en NEXAR. Esto no se puede deshacer.`
              : `Se borra «${toDelete.name}» y ya no le llega a Astur. Esto no se puede deshacer.`
          }
          confirmLabel="Sí, eliminar"
          cancelLabel="No, dejarla"
          danger
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            deleteInstitutionActivity(toDelete.id)
            if (toDelete.details.venueVideoId) void deleteMedia(toDelete.details.venueVideoId)
            setNotice({ message: `Eliminaste «${toDelete.name}».` })
            setToDelete(null)
            refresh()
          }}
        />
      )}

      {previewing && (
        <div className="inst-overlay" onClick={() => setPreviewing(null)}>
          <div
            className="inst-dialog inst-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inst-preview-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="inst-preview-dialog-head">
              <h2 id="inst-preview-dialog-title">Vista previa</h2>
              <StatusTag status={activityStatus(previewing)} />
            </div>
            <p>
              {activityStatus(previewing) === "rejected"
                ? "Así se vería tu actividad. Corregila y reenviala para que Astur la vuelva a revisar."
                : "Así se va a ver tu actividad en NEXAR cuando Astur la apruebe."}
            </p>
            <InstitutionActivityCard
              activity={toCatalogActivity(previewing)}
              preview
              meta={
                <>
                  {previewing.details.kind !== "single" && buildDateRangeText(previewing.details) && (
                    <span>{buildDateRangeText(previewing.details).replace(" / ", " al ")}</span>
                  )}
                  {previewing.details.spotsMode && (
                    <span>
                      {previewing.details.spotsMode === "unlimited"
                        ? "Cupos sin límite"
                        : `${previewing.details.spots} cupos`}
                    </span>
                  )}
                </>
              }
            />
            {previewing.details.description.trim() && (
              <p className="inst-preview-description">{previewing.details.description.trim()}</p>
            )}
            <div className="inst-dialog-actions">
              <button type="button" className="inst-primary-button" onClick={() => setPreviewing(null)} autoFocus>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {attendanceFor && (
        <AttendanceDialog activity={toCatalogActivity(attendanceFor)} onClose={() => setAttendanceFor(null)} />
      )}
    </main>
  )
}
