import ChipGroup from "@/components/account/ChipGroup"
import {
  categoryOptions,
  dayOptions,
  normalizeUruguayPhone,
  sortByOptions,
  timeOptions,
} from "@/components/account/accountOptions"
import { montevideoNeighborhoods } from "@/lib/activities"
import { firstName, newSeniorId } from "@/lib/storage"
import { type SeniorProfile } from "@/types"

/**
 * Pasos "La persona que acompañás" y "Qué le gusta" del moderador. Se usan
 * en el registro (pasos 2 y 3) y en el perfil para agregar o editar personas.
 */

export const OUTSIDE_MONTEVIDEO = "Fuera de Montevideo"
export const neighborhoodOptions = [...montevideoNeighborhoods, OUTSIDE_MONTEVIDEO]

export type SeniorDraft = {
  name: string
  neighborhood: string
  contact: "moderator" | "direct"
  phone: string
  preferredCategories: string[]
  preferredDays: string[]
  preferredTimes: string[]
}

export type SeniorField = "seniorName" | "seniorNeighborhood" | "seniorContact" | "seniorPhone"
export type SeniorErrors = Partial<Record<SeniorField, string>>

/** Orden para llevar el foco al primer error. */
export const seniorFieldOrder: SeniorField[] = [
  "seniorName",
  "seniorNeighborhood",
  "seniorContact",
  "seniorPhone",
]

export const emptySeniorDraft: SeniorDraft = {
  name: "",
  neighborhood: "",
  contact: "moderator",
  phone: "",
  preferredCategories: [],
  preferredDays: [],
  preferredTimes: [],
}

export function draftFromSenior(senior: SeniorProfile): SeniorDraft {
  return {
    name: senior.name,
    neighborhood: senior.neighborhood ?? "",
    contact: senior.contact,
    phone: senior.phone ?? "",
    preferredCategories: senior.preferredCategories,
    preferredDays: senior.preferredDays,
    preferredTimes: senior.preferredTimes,
  }
}

export function seniorFromDraft(draft: SeniorDraft, id = newSeniorId()): SeniorProfile {
  const direct = draft.contact === "direct"
  return {
    id,
    name: draft.name.trim(),
    neighborhood: draft.neighborhood || undefined,
    contact: draft.contact,
    phone: direct ? (normalizeUruguayPhone(draft.phone) ?? draft.phone.trim()) : undefined,
    preferredCategories: sortByOptions(draft.preferredCategories, categoryOptions),
    preferredDays: sortByOptions(
      draft.preferredDays,
      dayOptions.map((day) => day.value),
    ),
    preferredTimes: sortByOptions(draft.preferredTimes, timeOptions),
  }
}

export function validateSeniorPerson(draft: SeniorDraft): SeniorErrors {
  const errors: SeniorErrors = {}
  if (draft.name.trim().length < 2) {
    errors.seniorName = "Escribí el nombre de la persona que acompañás."
  }
  if (draft.contact === "direct") {
    if (!draft.phone.trim()) {
      errors.seniorPhone = "Escribí el celular de la persona para que la puedan llamar."
    } else if (!normalizeUruguayPhone(draft.phone)) {
      errors.seniorPhone =
        "Revisá el número: tiene que tener 9 dígitos y empezar con 09, por ejemplo 099 123 456."
    }
  }
  return errors
}

/** Lleva el foco al primer campo con error. Devuelve true si había alguno. */
export function focusFirstSeniorError(errors: SeniorErrors, idPrefix: string) {
  const first = seniorFieldOrder.find((name) => errors[name])
  if (!first) return false
  const element = document.getElementById(`${idPrefix}-${first}`)
  element?.focus()
  element?.scrollIntoView({ block: "center", behavior: "smooth" })
  return true
}

function TextInput({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  type = "text",
  placeholder,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  hint?: string
  type?: "text" | "tel"
  placeholder?: string
}) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy = [hint ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ")
  return (
    <label>
      {label}
      {hint && (
        <span className="account-chip-hint account-field-hint" id={hintId}>
          {hint}
        </span>
      )}
      <input
        id={id}
        type={type}
        inputMode={type === "tel" ? "tel" : undefined}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
      />
      {error && (
        <span className="registration-field-error" id={errorId} role="alert">
          {error}
        </span>
      )}
    </label>
  )
}

export function SeniorPersonFields({
  idPrefix,
  draft,
  onChange,
  errors,
}: {
  idPrefix: string
  draft: SeniorDraft
  onChange: (patch: Partial<SeniorDraft>, field?: SeniorField) => void
  errors: SeniorErrors
}) {
  const name = draft.name.trim() ? firstName(draft.name) : ""
  const directLabel = name ? `A ${name} directamente` : "A ella o él directamente"
  return (
    <div className="registration-fields">
      <TextInput
        id={`${idPrefix}-seniorName`}
        label="Nombre y apellido de la persona"
        placeholder="Ej.: María Rodríguez"
        value={draft.name}
        onChange={(value) => onChange({ name: value }, "seniorName")}
        error={errors.seniorName}
      />
      <ChipGroup
        id={`${idPrefix}-seniorNeighborhood`}
        legend={name ? `¿En qué barrio vive ${name}? (opcional)` : "¿En qué barrio vive? (opcional)"}
        hint="Nos ayuda a mostrarle actividades cerca."
        options={neighborhoodOptions}
        selected={draft.neighborhood ? [draft.neighborhood] : []}
        onChange={(next) =>
          onChange(
            // Tocar el barrio elegido lo desmarca (es opcional).
            { neighborhood: next[0] === draft.neighborhood ? "" : (next[0] ?? "") },
            "seniorNeighborhood",
          )
        }
        error={errors.seniorNeighborhood}
      />
      <ChipGroup
        id={`${idPrefix}-seniorContact`}
        legend="¿A quién contactan las instituciones?"
        hint="Cuando la anotes en una actividad, la institución llama a esta persona."
        options={[
          { value: "moderator", label: "A mí", ariaLabel: "A mí" },
          {
            value: "direct",
            label: directLabel,
            ariaLabel: directLabel,
          },
        ]}
        selected={[draft.contact]}
        onChange={(next) =>
          onChange(
            { contact: next[0] === "direct" ? "direct" : "moderator" },
            "seniorContact",
          )
        }
        error={errors.seniorContact}
      />
      {draft.contact === "direct" && (
        <TextInput
          id={`${idPrefix}-seniorPhone`}
          type="tel"
          label={name ? `Celular de ${name}` : "Celular de la persona"}
          placeholder="Ej.: 099 123 456"
          value={draft.phone}
          onChange={(value) => onChange({ phone: value }, "seniorPhone")}
          error={errors.seniorPhone}
        />
      )}
    </div>
  )
}

export function SeniorLikesFields({
  idPrefix,
  draft,
  onChange,
}: {
  idPrefix: string
  draft: SeniorDraft
  onChange: (patch: Partial<SeniorDraft>) => void
}) {
  return (
    <div className="registration-fields">
      <p className="account-notice account-notice-plain">
        Todo es opcional. Con esto te recomendamos actividades; lo podés cambiar
        cuando quieras desde tu perfil.
      </p>
      <ChipGroup
        id={`${idPrefix}-preferredCategories`}
        legend="Actividades que le gustan"
        hint="Podés elegir varias."
        options={categoryOptions}
        selected={draft.preferredCategories}
        multiple
        onChange={(next) => onChange({ preferredCategories: next })}
      />
      <ChipGroup
        id={`${idPrefix}-preferredDays`}
        legend="Días que le quedan bien"
        options={dayOptions}
        selected={draft.preferredDays}
        multiple
        onChange={(next) => onChange({ preferredDays: next })}
      />
      <ChipGroup
        id={`${idPrefix}-preferredTimes`}
        legend="Momento del día"
        options={timeOptions}
        selected={draft.preferredTimes}
        multiple
        onChange={(next) => onChange({ preferredTimes: next })}
      />
    </div>
  )
}

/** Indicador "Paso X de N" con barra segmentada. */
export function StepProgress({
  step,
  total,
  title,
}: {
  step: number
  total: number
  title: string
}) {
  return (
    <div className="account-progress-block">
      <p className="account-progress-text">
        <strong>
          Paso {step} de {total}
        </strong>{" "}
        · {title}
      </p>
      <div
        className="account-progress"
        role="progressbar"
        aria-label="Avance del registro"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-valuetext={`Paso ${step} de ${total}: ${title}`}
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={index + 1 < step ? "done" : index + 1 === step ? "current" : undefined}
          />
        ))}
      </div>
    </div>
  )
}
