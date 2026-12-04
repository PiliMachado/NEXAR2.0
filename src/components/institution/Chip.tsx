import { type ReactNode } from "react"

/** Botón de opción tipo píldora. Marcado: fondo celeste, borde azul y ✓. */
export default function Chip({
  selected,
  onClick,
  children,
  label,
  large = false,
  disabled = false,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
  label?: string
  large?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      className={`inst-chip${large ? " large" : ""}${selected ? " selected" : ""}`}
      aria-pressed={selected}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      {selected && (
        <span className="inst-chip-check" aria-hidden="true">
          ✓
        </span>
      )}
      {children}
    </button>
  )
}
