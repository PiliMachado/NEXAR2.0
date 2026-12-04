import { useEffect, useRef, useState } from "react"
import { emptyCatalogFilters, montevideoNeighborhoods } from "@/lib/activities"
import { type CatalogFilters, type CostFilter } from "@/types"

export default function Filters({
  selectedCategory,
  onCategoryChange,
  onBack,
  expanded = false,
  freeLabel,
  onShowMap,
  filters = emptyCatalogFilters,
  onFiltersChange = () => undefined,
}: {
  selectedCategory?: string
  onCategoryChange?: (category?: string) => void
  onBack?: () => void
  expanded?: boolean
  freeLabel?: "Gratis" | "Sin costo"
  onShowMap?: (neighborhoods?: string[]) => void
  filters?: CatalogFilters
  onFiltersChange?: (filters: CatalogFilters) => void
}) {
  const [zoneOpen, setZoneOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  // En celular el panel es un cajón: al abrir, el foco entra; Escape lo cierra y devuelve el foco.
  useEffect(() => {
    if (!filtersOpen) return
    closeRef.current?.focus({ preventScroll: true })
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      setFiltersOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener("keydown", closeOnEscape)
    return () => document.removeEventListener("keydown", closeOnEscape)
  }, [filtersOpen])
  const [openSections, setOpenSections] = useState<string[]>([])
  const isOpen = (id: string) => openSections.includes(id)
  const toggleSection = (id: string) =>
    setOpenSections((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    )
  const [selectedNeighborhoods, setSelectedNeighborhoods] = useState<string[]>(
    filters.neighborhoods,
  )
  useEffect(() => {
    setSelectedNeighborhoods(filters.neighborhoods)
  }, [filters.neighborhoods])
  const types = [
    "Actividad física",
    "Arte y Manualidades",
    "Ciencia",
    "Idiomas",
    "Intercambios Culturales",
    "Literarios y Escritura",
    "Lúdicas Cognitivas",
    "Religión",
    "Tecnológicas",
    "Vivenciales",
  ]
  const costOptions: { id: CostFilter; label: string }[] = [
    { id: "free", label: freeLabel ?? (expanded ? "Gratis" : "Sin costo") },
    { id: "paid", label: "Con costo" },
    { id: "consult", label: "Consultar $" },
  ]

  return (
    <>
      <button
        ref={triggerRef}
        className="mobile-filter-trigger"
        onClick={() => setFiltersOpen(true)}
        aria-expanded={filtersOpen}
      >
        <img src="/assets/0080f.svg" alt="" />
        Abrir filtros
      </button>
      <aside className={filtersOpen ? "filters mobile-open" : "filters"}>
      <button
        ref={closeRef}
        className="mobile-filter-close"
        onClick={() => {
          setFiltersOpen(false)
          triggerRef.current?.focus()
        }}
        aria-label="Cerrar filtros"
      >
        ×
      </button>
      {onBack && (
        <button className="filters-back" onClick={onBack}>
          ←&nbsp;&nbsp; Volver
        </button>
      )}
      <div className="filter-title">
        <strong>Filtros</strong>
        <button
          onClick={() => {
            onCategoryChange?.()
            onFiltersChange(emptyCatalogFilters)
          }}
        >
          Limpiar
        </button>
      </div>
      {expanded && (
      <fieldset>
        <button
          type="button"
          className={isOpen("zone") ? "filter-legend open" : "filter-legend"}
          onClick={() => toggleSection("zone")}
          aria-expanded={isOpen("zone")}
        >
          Zona
          <span aria-hidden="true">⌄</span>
        </button>
        {isOpen("zone") && (
          <div className="filter-options">
<button
              className={zoneOpen ? "zone-selector open" : "zone-selector"}
              onClick={() => setZoneOpen((current) => !current)}
              aria-expanded={zoneOpen}
              aria-haspopup="listbox"
            >
              Montevideo
              <span>⌄</span>
            </button>
            {zoneOpen && (
              <div className="zone-options" aria-label="Barrios de Montevideo">
                <div className="zone-options-heading">
                  <strong>Barrios de Montevideo</strong>
                  <button
                    onClick={() =>
                      setSelectedNeighborhoods(
                        selectedNeighborhoods.length === montevideoNeighborhoods.length
                          ? []
                          : montevideoNeighborhoods,
                      )
                    }
                  >
                    {selectedNeighborhoods.length === montevideoNeighborhoods.length
                      ? "Quitar todos"
                      : "Todos"}
                  </button>
                </div>
                <div className="neighborhood-list">
                  {montevideoNeighborhoods.map((neighborhood) => (
                    <label key={neighborhood}>
                      <input
                        type="checkbox"
                        checked={selectedNeighborhoods.includes(neighborhood)}
                        onChange={(event) =>
                          setSelectedNeighborhoods((current) =>
                            event.target.checked
                              ? [...current, neighborhood]
                              : current.filter((item) => item !== neighborhood),
                          )
                        }
                      />
                      {neighborhood}
                    </label>
                  ))}
                </div>
                <button
                  className="apply-zone-filter"
                  onClick={() => {
                    setZoneOpen(false)
                    onFiltersChange({
                      ...filters,
                      neighborhoods: selectedNeighborhoods,
                    })
                    onShowMap?.(selectedNeighborhoods)
                  }}
                >
                  Ver{" "}
                  {selectedNeighborhoods.length
                    ? `${selectedNeighborhoods.length} barrios`
                    : "todo Montevideo"}{" "}
                  en el mapa
                </button>
              </div>
            )}

          </div>
        )}
      </fieldset>
      )}
      <fieldset>
        <button
          type="button"
          className={isOpen("cost") ? "filter-legend open" : "filter-legend"}
          onClick={() => toggleSection("cost")}
          aria-expanded={isOpen("cost")}
        >
          Costo
          <span aria-hidden="true">⌄</span>
        </button>
        {isOpen("cost") && (
          <div className="filter-options">
{costOptions.map((option) => (
          <label key={option.id}>
            <input
              type="checkbox"
              checked={filters.costs.includes(option.id)}
              onChange={(event) =>
                onFiltersChange({
                  ...filters,
                  costs: event.target.checked
                    ? [...filters.costs, option.id]
                    : filters.costs.filter((cost) => cost !== option.id),
                })
              }
            />{" "}
            {option.label}
          </label>
        ))}
          </div>
        )}
      </fieldset>
      <fieldset>
        <button
          type="button"
          className={isOpen("type") ? "filter-legend open" : "filter-legend"}
          onClick={() => toggleSection("type")}
          aria-expanded={isOpen("type")}
        >
          Tipo
          <span aria-hidden="true">⌄</span>
        </button>
        {isOpen("type") && (
          <div className="filter-options">
{types.map((label) => (
          <label key={label}>
            <input
              type="checkbox"
              checked={label === selectedCategory}
              onChange={(event) => {
                onCategoryChange?.(event.target.checked ? label : undefined)
              }}
            />{" "}
            {label}
          </label>
        ))}
          </div>
        )}
      </fieldset>
      {expanded && (
      <fieldset>
        <button
          type="button"
          className={isOpen("day") ? "filter-legend open" : "filter-legend"}
          onClick={() => toggleSection("day")}
          aria-expanded={isOpen("day")}
        >
          Día
          <span aria-hidden="true">⌄</span>
        </button>
        {isOpen("day") && (
          <div className="filter-options">
{[
              "Lunes",
              "Martes",
              "Miércoles",
              "Jueves",
              "Viernes",
              "Sábado",
              "Domingo",
            ].map((label) => (
              <label key={label}>
                <input
                  type="checkbox"
                  checked={filters.days.includes(label)}
                  onChange={(event) =>
                    onFiltersChange({
                      ...filters,
                      days: event.target.checked
                        ? [...filters.days, label]
                        : filters.days.filter((day) => day !== label),
                    })
                  }
                />{" "}
                {label}
              </label>
            ))}
          </div>
        )}
      </fieldset>
      )}
      <fieldset>
        <button
          type="button"
          className={isOpen("institution") ? "filter-legend open" : "filter-legend"}
          onClick={() => toggleSection("institution")}
          aria-expanded={isOpen("institution")}
        >
          Institución
          <span aria-hidden="true">⌄</span>
        </button>
        {isOpen("institution") && (
          <div className="filter-options">
{[
          { id: "UNI 3", label: "UNI 3" },
          { id: "UCU", label: "Universidad Católica" },
          ...(expanded
            ? [
                { id: "Campus Punta del Este", label: "Campus Punta del Este" },
                { id: "Campus Salto", label: "Campus Salto" },
              ]
            : []),
        ].map((institution) => (
          <label key={institution.id}>
            <input
              type="checkbox"
              checked={filters.institutions.includes(institution.id)}
              onChange={(event) =>
                onFiltersChange({
                  ...filters,
                  institutions: event.target.checked
                    ? [...filters.institutions, institution.id]
                    : filters.institutions.filter(
                        (item) => item !== institution.id,
                      ),
                })
              }
            />{" "}
            {institution.label}
          </label>
        ))}
          </div>
        )}
      </fieldset>
      </aside>
      {filtersOpen && (
        <button
          className="filter-drawer-backdrop"
          onClick={() => setFiltersOpen(false)}
          aria-label="Cerrar filtros"
        />
      )}
    </>
  )
}
