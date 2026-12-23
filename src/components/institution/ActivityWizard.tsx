import { useEffect, useMemo, useRef, useState } from "react"
import { type CatalogActivity } from "@/catalog"
import ConfirmDialog from "@/components/institution/ConfirmDialog"
import InstitutionActivityCard from "@/components/institution/InstitutionActivityCard"
import StepCost from "@/components/institution/StepCost"
import StepPhoto from "@/components/institution/StepPhoto"
import StepReview from "@/components/institution/StepReview"
import StepWhat from "@/components/institution/StepWhat"
import StepWhen from "@/components/institution/StepWhen"
import StepWhere from "@/components/institution/StepWhere"
import VenueMedia from "@/components/institution/VenueMedia"
import { validateStep, wizardSteps, type StepErrors } from "@/components/institution/wizardSteps"
import {
  buildCostText,
  buildDateRangeText,
  buildPlaceText,
  buildScheduleText,
  emptyInstitutionForm,
  activityStatus,
  formToInstitutionActivity,
  institutionActivityToForm,
  nextStatus,
  saveInstitutionActivity,
  type InstitutionActivity,
  type InstitutionActivityForm,
} from "@/lib/institutionActivities"

const REVIEW_STEP = wizardSteps.length - 1

export default function ActivityWizard({
  institutionName,
  editing,
  venues,
  onCancel,
  onSaved,
}: {
  institutionName: string
  editing?: InstitutionActivity
  venues: string[]
  onCancel: () => void
  onSaved: (activity: InstitutionActivity, wasEditing: boolean) => void
}) {
  const [form, setForm] = useState<InstitutionActivityForm>(() =>
    editing ? institutionActivityToForm(editing) : emptyInstitutionForm(),
  )
  const [step, setStep] = useState(editing ? REVIEW_STEP : 0)
  const [errors, setErrors] = useState<StepErrors>({})
  const [returnToReview, setReturnToReview] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const [saveError, setSaveError] = useState("")
  const [dirty, setDirty] = useState(false)
  const [confirmReverify, setConfirmReverify] = useState(false)
  const editingStatus = editing ? activityStatus(editing) : null
  const headingRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  const update = (patch: Partial<InstitutionActivityForm>) => {
    setForm((current) => ({ ...current, ...patch }))
    setDirty(true)
    // Al corregir, se borran los avisos de los campos tocados.
    setErrors((current) => (Object.keys(current).length ? {} : current))
  }

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      window.scrollTo({ top: 0 })
      return
    }
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.closest(".inst-wizard")?.scrollIntoView({ block: "start" })
  }, [step])

  const previewActivity = useMemo<CatalogActivity>(
    () => ({
      id: "preview",
      category: form.categories[0] ?? "",
      name: form.name.trim(),
      place: buildPlaceText(form),
      schedule: buildScheduleText(form),
      cost: buildCostText(form),
      institution: institutionName,
      image: form.image ?? "",
    }),
    [form, institutionName],
  )

  function goTo(next: number) {
    setErrors({})
    setSaveError("")
    setStep(next)
  }

  function showErrors(found: StepErrors) {
    setErrors(found)
    window.setTimeout(() => {
      const first = document.querySelector<HTMLElement>(".inst-field.has-error")
      first?.scrollIntoView({ block: "center" })
      const focusable = first?.querySelector<HTMLElement>("input, textarea, button:not([disabled])")
      focusable?.focus({ preventScroll: true })
    }, 0)
  }

  function next() {
    const found = validateStep(step, form)
    if (Object.keys(found).length > 0) {
      showErrors(found)
      return
    }
    if (returnToReview) {
      setReturnToReview(false)
      goTo(REVIEW_STEP)
      return
    }
    goTo(Math.min(REVIEW_STEP, step + 1))
  }

  function editSection(target: number) {
    setReturnToReview(true)
    goTo(target)
  }

  function publish(confirmed = false) {
    for (let index = 0; index < REVIEW_STEP; index += 1) {
      const found = validateStep(index, form)
      if (Object.keys(found).length > 0) {
        setReturnToReview(true)
        setStep(index)
        showErrors(found)
        return
      }
    }
    // Editar datos importantes de una actividad aprobada la vuelve a verificación.
    if (!confirmed && editingStatus === "approved" && nextStatus(editing, form) === "pending") {
      setConfirmReverify(true)
      return
    }
    setConfirmReverify(false)
    const activity = formToInstitutionActivity(form, institutionName, editing)
    if (!saveInstitutionActivity(activity)) {
      setSaveError(
        "No pudimos guardar la actividad: el navegador se quedó sin espacio. Probá con una foto de la galería en lugar de una propia.",
      )
      return
    }
    onSaved(activity, Boolean(editing))
  }

  const current = wizardSteps[step]
  const isReview = step === REVIEW_STEP
  const dateRange = buildDateRangeText(form)

  return (
    <div className="inst-wizard">
      <div className="inst-wizard-top">
        <button
          type="button"
          className="back-button inst-back"
          onClick={() => (dirty ? setConfirmExit(true) : onCancel())}
        >
          <span aria-hidden="true">←</span> Volver al panel
        </button>
        <p className="public-eyebrow">
          <span />
          {editing ? "Editar actividad" : "Cargar nueva actividad"}
        </p>
        <h1 className="inst-wizard-title">{editing ? editing.name : "Nueva actividad"}</h1>
      </div>

      <div className="inst-progress-block">
        <p className="inst-progress-text">
          <strong>
            Paso {step + 1} de {wizardSteps.length}
          </strong>{" "}
          · {current.title}
        </p>
        <div
          className="inst-progress"
          role="progressbar"
          aria-label="Avance del formulario"
          aria-valuemin={1}
          aria-valuemax={wizardSteps.length}
          aria-valuenow={step + 1}
          aria-valuetext={`Paso ${step + 1} de ${wizardSteps.length}: ${current.title}`}
        >
          {wizardSteps.map((item, index) => (
            <span
              key={item.key}
              className={index < step ? "done" : index === step ? "current" : undefined}
            />
          ))}
        </div>
        <ol className="inst-step-list" aria-hidden="true">
          {wizardSteps.map((item, index) => (
            <li key={item.key} className={index < step ? "done" : index === step ? "current" : undefined}>
              <span>{index < step ? "✓" : index + 1}</span>
              {item.title}
            </li>
          ))}
        </ol>
      </div>

      <div className="inst-wizard-layout">
        <div className="inst-wizard-main">
          <h2 className="inst-step-heading" ref={headingRef} tabIndex={-1}>
            {current.heading}
          </h2>
          {Object.keys(errors).length > 0 && (
            <p className="inst-error-summary" role="alert">
              Falta completar algo en este paso. Te lo marcamos en rojo.
            </p>
          )}

          <div className="inst-step-body">
            {step === 0 && <StepWhat form={form} update={update} errors={errors} />}
            {step === 1 && <StepWhen form={form} update={update} errors={errors} />}
            {step === 2 && (
              <>
                <StepWhere form={form} update={update} errors={errors} venues={venues} />
                {form.modality === "presencial" && (
                  <VenueMedia form={form} update={update} errors={errors} />
                )}
              </>
            )}
            {step === 3 && <StepCost form={form} update={update} errors={errors} />}
            {step === 4 && <StepPhoto form={form} update={update} errors={errors} />}
            {isReview && <StepReview form={form} onEdit={editSection} />}
          </div>

          {saveError && (
            <p className="inst-error" role="alert">
              <span aria-hidden="true">!</span>
              {saveError}
            </p>
          )}

          <div className="inst-wizard-nav">
            {step > 0 && !returnToReview ? (
              <button type="button" className="inst-secondary-button big" onClick={() => goTo(step - 1)}>
                <span aria-hidden="true">←</span> Atrás
              </button>
            ) : returnToReview ? (
              <button
                type="button"
                className="inst-secondary-button big"
                onClick={() => {
                  setReturnToReview(false)
                  goTo(REVIEW_STEP)
                }}
              >
                <span aria-hidden="true">←</span> Volver al resumen
              </button>
            ) : (
              <span />
            )}
            {isReview ? (
              <button type="button" className="inst-primary-button big" onClick={() => publish()}>
                {!editing
                  ? "Enviar a Astur"
                  : editingStatus === "approved"
                    ? "Guardar cambios"
                    : "Guardar y reenviar a Astur"}
              </button>
            ) : (
              <button type="button" className="inst-primary-button big" onClick={next}>
                {returnToReview ? "Listo, ver resumen" : "Siguiente"}{" "}
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
          {isReview && (
            <p className="inst-help center">
              {editingStatus === "approved"
                ? "Si cambiás el nombre, la fecha, el lugar, la foto o el video, Astur la vuelve a verificar antes de mostrarla."
                : "Antes de aparecer en NEXAR, el equipo de Astur revisa la actividad. Te avisamos cuando esté publicada."}
            </p>
          )}
        </div>

        <aside className={previewOpen ? "inst-preview open" : "inst-preview"} aria-label="Vista previa">
          <button
            type="button"
            className="inst-preview-toggle"
            aria-expanded={previewOpen}
            aria-controls="inst-preview-body"
            onClick={() => setPreviewOpen(!previewOpen)}
          >
            {previewOpen ? "Ocultar vista previa" : "Ver cómo va quedando la tarjeta"}
            <span aria-hidden="true">{previewOpen ? "▲" : "▼"}</span>
          </button>
          <div className="inst-preview-body" id="inst-preview-body">
            <p className="inst-preview-title">Así se va a ver tu actividad</p>
            <InstitutionActivityCard
              activity={previewActivity}
              preview
              meta={
                <>
                  {dateRange && form.kind !== "single" && <span>{dateRange.replace(" / ", " al ")}</span>}
                  {form.spotsMode && (
                    <span>{form.spotsMode === "unlimited" ? "Cupos sin límite" : `${form.spots} cupos`}</span>
                  )}
                </>
              }
            />
            {form.description.trim() && (
              <p className="inst-preview-description">{form.description.trim()}</p>
            )}
          </div>
        </aside>
      </div>

      {confirmReverify && (
        <ConfirmDialog
          title="La actividad vuelve a verificación"
          message="Cambiaste datos importantes (nombre, fecha, lugar, foto o video). Mientras Astur la revisa, la actividad no se ve en NEXAR. ¿Querés guardar igual?"
          confirmLabel="Sí, guardar y enviar"
          cancelLabel="Seguir editando"
          onCancel={() => setConfirmReverify(false)}
          onConfirm={() => publish(true)}
        />
      )}

      {confirmExit && (
        <ConfirmDialog
          title="¿Salir sin guardar?"
          message="Si volvés al panel ahora, se pierde lo que cargaste en este formulario."
          confirmLabel="Salir sin guardar"
          cancelLabel="Seguir cargando"
          danger
          onCancel={() => setConfirmExit(false)}
          onConfirm={onCancel}
        />
      )}
    </div>
  )
}
