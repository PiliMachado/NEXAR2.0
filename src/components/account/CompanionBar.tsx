import { useEffect, useRef, useState } from "react"
import { firstName, initialsOf } from "@/lib/storage"
import { type SeniorProfile } from "@/types"
import "@/styles/accounts.css"

/**
 * Barra "Acompañando a María" (cuentas de moderador). Va fija debajo del
 * header en todo el sitio público: recuerda a nombre de quién se anota y
 * permite cambiar de persona o agregar otra.
 */
export default function CompanionBar({
  seniors,
  activeId,
  onSelect,
  onAdd,
}: {
  seniors: SeniorProfile[]
  activeId?: string
  onSelect: (id: string) => void
  onAdd: () => void
}) {
  const [open, setOpen] = useState(false)
  const barRef = useRef<HTMLDivElement>(null)
  const active = seniors.find((item) => item.id === activeId) ?? seniors[0]
  const several = seniors.length > 1

  // Escape o tocar afuera cierra la lista.
  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false)
        document.getElementById("companion-toggle")?.focus()
      }
    }
    function onPointer(event: PointerEvent) {
      if (barRef.current && !barRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPointer)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPointer)
    }
  }, [open])

  if (!active) return null

  return (
    <div className="companion-bar" ref={barRef}>
      <div className="companion-bar-inner">
        <span className="companion-avatar" aria-hidden="true">
          {initialsOf(active.name)}
        </span>
        <p className="companion-label" aria-live="polite">
          <span>Acompañando a</span> <strong>{active.name}</strong>
        </p>
        <div className="companion-actions">
          {several ? (
            <button
              type="button"
              id="companion-toggle"
              className="companion-button"
              aria-expanded={open}
              aria-controls="companion-list"
              onClick={() => setOpen((current) => !current)}
            >
              Cambiar
              <span aria-hidden="true" className="companion-caret">
                {open ? "▲" : "▼"}
              </span>
            </button>
          ) : null}
          <button
            type="button"
            className={several ? "companion-button ghost companion-add-wide" : "companion-button ghost"}
            onClick={onAdd}
          >
            <span aria-hidden="true">+</span> Agregar persona
          </button>
        </div>
      </div>
      {several && open && (
        <div className="companion-list" id="companion-list">
          <p className="companion-list-title">¿A quién acompañás ahora?</p>
          <ul>
            {seniors.map((senior) => {
              const isActive = senior.id === active.id
              return (
                <li key={senior.id}>
                  <button
                    type="button"
                    className={isActive ? "companion-option active" : "companion-option"}
                    aria-current={isActive ? "true" : undefined}
                    onClick={() => {
                      setOpen(false)
                      if (!isActive) onSelect(senior.id)
                    }}
                  >
                    <span className="companion-avatar small" aria-hidden="true">
                      {initialsOf(senior.name)}
                    </span>
                    <span className="companion-option-text">
                      <strong>{senior.name}</strong>
                      <span>
                        {isActive
                          ? "Es a quien acompañás ahora"
                          : `Acompañar a ${firstName(senior.name)}`}
                      </span>
                    </span>
                    {isActive && (
                      <span className="companion-check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
          <button
            type="button"
            className="companion-button ghost companion-add-list"
            onClick={() => {
              setOpen(false)
              onAdd()
            }}
          >
            <span aria-hidden="true">+</span> Agregar persona
          </button>
        </div>
      )}
    </div>
  )
}
