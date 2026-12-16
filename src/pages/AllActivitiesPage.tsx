import { useEffect, useState } from "react"
import { catalogActivities } from "@/catalog"
import Filters from "@/components/Filters"
import ListingActivityCard from "@/components/ListingActivityCard"
import { homeCategories } from "@/data/home"
import { emptyCatalogFilters, matchesCatalogFilters } from "@/lib/activities"
import { activitySlug } from "@/lib/activityRoutes"
import {
  activitiesLabel,
  matchesSearch,
  sortActivities,
  sortOptions,
  type SortOption,
} from "@/lib/search"
import "@/styles/search.css"
import "@/styles/capacity.css"
import { type Activity, type CatalogFilters } from "@/types"

export default function AllActivitiesPage({
  onCategory,
  onOpen,
  onShowMap,
  filters,
  onFiltersChange,
  initialQuery,
  highlight,
}: {
  onCategory: (category: string) => void
  onOpen: (activity: Activity) => void
  onShowMap: (activities: Activity[], neighborhoods?: string[]) => void
  filters: CatalogFilters
  onFiltersChange: (filters: CatalogFilters) => void
  initialQuery?: string
  /** Slug de una actividad a resaltar (la institución viene a ver la suya). */
  highlight?: string
}) {
  const [query, setQuery] = useState(initialQuery ?? "")
  const [lastInitialQuery, setLastInitialQuery] = useState(initialQuery)
  const [sort, setSort] = useState<SortOption>("suggested")
  const [lastHighlight, setLastHighlight] = useState<string | undefined>()

  const highlighted = highlight
    ? catalogActivities.find((activity) => activitySlug(activity) === highlight)
    : undefined

  // La institución viene a ver su actividad: se limpia la búsqueda para que
  // la tarjeta quede visible.
  if (highlight !== lastHighlight) {
    setLastHighlight(highlight)
    if (highlighted) setQuery("")
  }

  useEffect(() => {
    if (!highlighted) return
    if (Object.values(filters).some((values) => values.length > 0)) {
      onFiltersChange(emptyCatalogFilters)
    }
    // Se espera a que termine el scroll al inicio de la navegación.
    const center = () =>
      document
        .getElementById("actividad-destacada")
        ?.scrollIntoView({ behavior: "auto", block: "center" })
    // Se repite cuando terminan de cargar las fotos de arriba (mueven la página).
    const timers = [400, 1200].map((delay) => window.setTimeout(center, delay))
    return () => timers.forEach((timer) => window.clearTimeout(timer))
    // Solo al llegar con una actividad destacada nueva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlighted?.id])

  // Si App manda una búsqueda nueva (p. ej. desde el Inicio), la tomamos.
  if (initialQuery !== lastInitialQuery) {
    setLastInitialQuery(initialQuery)
    setQuery(initialQuery ?? "")
  }

  const searchedActivities = catalogActivities.filter((activity) =>
    matchesSearch(activity, query),
  )
  const filteredActivities = sortActivities(
    searchedActivities.filter((activity) =>
      matchesCatalogFilters(activity, filters),
    ),
    sort,
    query,
  )
  const hasFilters = Object.values(filters).some((values) => values.length > 0)
  const hiddenByFilters = searchedActivities.length - filteredActivities.length

  const clearAll = () => {
    setQuery("")
    onFiltersChange(emptyCatalogFilters)
  }

  return (
    <>
      {highlighted && (
        <section className="highlight-banner" aria-label="Vista previa de tu actividad">
          <p>
            Así ven las personas tu actividad en NEXAR
            <span>Tu actividad está marcada con un borde azul y la etiqueta "Tu actividad".</span>
          </p>
          <button
            type="button"
            onClick={() => {
              window.location.hash = "#/institucion"
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
            Volver a mi panel
          </button>
        </section>
      )}
      <section className="all-search-area">
        <p>Buscá tu actividad por nombre, categoría, barrio o institución.</p>
        <div className="all-search-actions">
          <form
            className="all-search-box"
            role="search"
            onSubmit={(event) => event.preventDefault()}
          >
            <img src="/assets/c1980.svg" alt="" />
            <input
              type="search"
              enterKeyHint="search"
              aria-label="Buscar actividades"
              placeholder="Escribí acá tu actividad..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button
                type="button"
                className="search-clear-button"
                onClick={() => setQuery("")}
                aria-label="Borrar búsqueda"
              >
                <span aria-hidden="true">×</span>
                Borrar
              </button>
            )}
          </form>
          <button
            className="search-map-button"
            onClick={() =>
              onShowMap(filteredActivities, filters.neighborhoods)
            }
          >
            <img src="/assets/11810.svg" alt="" />
            Ver mapa
          </button>
        </div>
      </section>
      <main className="all-activities-layout">
        <Filters
          expanded
          onCategoryChange={(category) => category && onCategory(category)}
          filters={filters}
          onFiltersChange={onFiltersChange}
          onShowMap={(neighborhoods = []) => {
            const mapFilters = { ...filters, neighborhoods }
            onShowMap(
              searchedActivities.filter((activity) =>
                matchesCatalogFilters(activity, mapFilters),
              ),
              neighborhoods,
            )
          }}
        />
        <section className="all-results">
          <div className="results-heading">
            <h1 aria-live="polite">
              {activitiesLabel(filteredActivities.length)}
            </h1>
            <label className="results-sort">
              Ordenar:
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortOption)}
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {filteredActivities.length === 0 ? (
            <div className="empty-state search-empty">
              <span className="empty-icon">
                <img src="/assets/c1980.svg" alt="" />
              </span>
              <h3>No encontramos actividades con esa búsqueda</h3>
              <p>
                Probá con otra palabra, revisá cómo está escrita o quitá
                algunos filtros.
              </p>
              {hasFilters && hiddenByFilters > 0 && (
                <p className="search-empty-hint">
                  Hay {activitiesLabel(hiddenByFilters)} con tu búsqueda si
                  quitás los filtros.
                </p>
              )}
              <button type="button" onClick={clearAll}>
                Limpiar búsqueda y filtros
              </button>
              <div className="search-suggestions">
                <p>O mirá una categoría:</p>
                {homeCategories.slice(0, 4).map((category) => (
                  <button
                    key={category.label}
                    type="button"
                    onClick={() => onCategory(category.label)}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="all-cards-grid">
              {filteredActivities.map((activity) => (
                <ListingActivityCard
                  key={activity.id}
                  activity={activity}
                  onOpen={onOpen}
                  highlighted={activity.id === highlighted?.id}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  )
}
