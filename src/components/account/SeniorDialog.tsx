import { useEffect, useRef, useState } from "react"
import {
  SeniorLikesFields,
  SeniorPersonFields,
  StepProgress,
  draftFromSenior,
  emptySeniorDraft,
  focusFirstSeniorError,
  seniorFromDraft,
  validateSeniorPerson,
  type SeniorDraft,
  type SeniorErrors,
  type SeniorField,
} from "@/components/account/SeniorFields"
import { firstName } from "@/lib/storage"
import useDialog from "@/lib/useDialog"
import { type SeniorProfile } from "@/types"
import "@/styles/accounts.css"

/**
 * Agregar o editar una persona acompañada (moderador), en 2 pasos:
 * "La persona" y "Qué le gusta". Son los mismos pasos 2 y 3 del registro.
 */
export default function SeniorDialog({
  senior,
  onClose,
  onSave,
}: {
  /** Si viene, se edita esa persona; si no, se agrega una nueva. */
  senior?: SeniorProfile
  onClose: () => void
  onSave: (senior: SeniorProfile) => void
}) {
  const dialogRef = useDialog<HTMLFormElement>(onClose)
  const [step, setStep] = useState(1)
  const [draft, setDraft] = useState<SeniorDraft>(() =>
    senior ? draftFromSenior(senior) : emptySeniorDraft,
  )
  const [errors, setErrors] = useState<SeniorErrors>({})
  const headingRef = useRef<HTMLHeadingElement>(null)
  const stepChanged = useRef(false)
  const editing = Boolean(senior)

  useEffect(() => {
    if (!stepChanged.current) return
    stepChanged.current = false
    headingRef.current?.focus()
    headingRef.current?.scrollIntoView({ block: "start" })
  }, [step])

  function change(patch: Partial<SeniorDraft>, field?: SeniorField) {
    setDraft((current) => ({ ...current, ...patch }))
    if (field && errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function next() {
    if (step === 1) {
      const nextErrors = validateSeniorPerson(draft)
      setErrors(nextErrors)
      if (focusFirstSeniorError(nextErrors, "senior-dialog")) return
      stepChanged.current = true
      setStep(2)
      return
    }
    onSave(seniorFromDraft(draft, senior?.id))
  }

  const name = draft.name.trim() ? firstName(draft.name) : ""

  return (
    <div
      className="registration-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="senior-dialog-title"
    >
      <form
        ref={dialogRef}
        className="registration-modal account-registration"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          next()
        }}
      >
        <div className="account-registration-body">
          <button
            type="button"
            className="registration-close"
            onClick={onClose}
            aria-label="Cerrar"
          >
            ×
          </button>
          <div className="registration-heading">
            <span>
              <img src="/assets/06909.svg" alt="" />
            </span>
            <div>
              <small>PERSONAS QUE ACOMPAÑÁS</small>
              <h2 id="senior-dialog-title">
                {editing ? `Editar a ${firstName(senior?.name ?? "")}` : "Agregar otra persona"}
              </h2>
            </div>
          </div>
          <StepProgress
            step={step}
            total={2}
            title={step === 1 ? "La persona que acompañás" : name ? `Qué le gusta a ${name}` : "Qué le gusta"}
          />
          <h3 className="account-step-heading" ref={headingRef} tabIndex={-1}>
            {step === 1 ? "La persona que acompañás" : name ? `¿Qué le gusta a ${name}?` : "¿Qué le gusta?"}
          </h3>
          {step === 1 ? (
            <SeniorPersonFields
              idPrefix="senior-dialog"
              draft={draft}
              onChange={change}
              errors={errors}
            />
          ) : (
            <SeniorLikesFields idPrefix="senior-dialog" draft={draft} onChange={change} />
          )}
        </div>
        <div className="account-registration-footer">
          <div className="account-step-nav">
            {step > 1 ? (
              <button
                type="button"
                className="account-step-secondary"
                onClick={() => {
                  stepChanged.current = true
                  setStep(1)
                }}
              >
                <span aria-hidden="true">←</span> Atrás
              </button>
            ) : (
              <button type="button" className="account-step-secondary" onClick={onClose}>
                Cancelar
              </button>
            )}
            <button type="submit" className="registration-submit">
              {step === 1 ? (
                <>
                  Siguiente <span aria-hidden="true">→</span>
                </>
              ) : editing ? (
                "Guardar cambios"
              ) : (
                `Agregar a ${name || "la persona"}`
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
