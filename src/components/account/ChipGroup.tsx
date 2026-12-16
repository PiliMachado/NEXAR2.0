/**
 * Opción de chip. Si la etiqueta es una abreviatura ("Lun"), el valor se usa
 * como nombre accesible; `ariaLabel` permite elegirlo a mano.
 */
type ChipOption = string | { value: string; label: string; ariaLabel?: string }

function optionValue(option: ChipOption) {
  return typeof option === "string" ? option : option.value
}

function optionLabel(option: ChipOption) {
  return typeof option === "string" ? option : option.label
}

/**
 * Grupo de chips tipo píldora (mismo estilo que "Elegí tus intereses").
 * - multiple: cada chip se prende y apaga (aria-pressed).
 * - simple: se elige una sola opción (radiogroup).
 */
export default function ChipGroup({
  id,
  legend,
  hint,
  options,
  selected,
  multiple = false,
  onChange,
  error,
}: {
  id: string
  legend: string
  hint?: string
  options: ChipOption[]
  selected: string[]
  multiple?: boolean
  onChange: (next: string[]) => void
  error?: string
}) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const legendId = `${id}-legend`
  const describedBy =
    [hint ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ") ||
    undefined

  return (
    <fieldset
      className={error ? "account-chip-group has-error" : "account-chip-group"}
      aria-describedby={describedBy}
    >
      <legend id={legendId}>{legend}</legend>
      {hint && (
        <p className="account-chip-hint" id={hintId}>
          {hint}
        </p>
      )}
      <div
        className="interest-options account-chips"
        role={multiple ? "group" : "radiogroup"}
        aria-labelledby={legendId}
      >
        {options.map((option, index) => {
          const value = optionValue(option)
          const label = optionLabel(option)
          const ariaLabel =
            typeof option === "string"
              ? undefined
              : (option.ariaLabel ?? (label !== value ? value : undefined))
          const isSelected = selected.includes(value)
          return (
            <button
              key={value}
              id={index === 0 ? id : undefined}
              type="button"
              className={isSelected ? "selected" : ""}
              role={multiple ? undefined : "radio"}
              aria-pressed={multiple ? isSelected : undefined}
              aria-checked={multiple ? undefined : isSelected}
              aria-label={ariaLabel}
              aria-invalid={error && index === 0 ? true : undefined}
              onClick={() => {
                if (multiple) {
                  onChange(
                    isSelected
                      ? selected.filter((item) => item !== value)
                      : [...selected, value],
                  )
                  return
                }
                onChange([value])
              }}
            >
              {isSelected && <span aria-hidden="true">✓</span>}
              {label}
            </button>
          )
        })}
      </div>
      {error && (
        <span className="registration-field-error" id={errorId} role="alert">
          {error}
        </span>
      )}
    </fieldset>
  )
}
