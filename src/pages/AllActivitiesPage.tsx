import { useState } from "react"
import { catalogActivities } from "@/catalog"
import Filters from "@/components/Filters"
import ListingActivityCard from "@/components/ListingActivityCard"
import { homeCategories } from "@/data/home"
import { emptyCatalogFilters, matchesCatalogFilters } from "@/lib/activities"
import {
  activitiesLabel,
  matchesSearch,
  sortActivities,
  sortOptions,
  type SortOption,
} from "@/lib/search"
import "@/styles/search.css"
import { type Activity, type CatalogFilters } from "@/types"

export default function AllActivitiesPage({
  onCategory,
  onOpen,
  onShowMap,
  filters,
  onFiltersChange,
  initialQuery,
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
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  )
}
