import { useState } from "react"
import { catalogActivities } from "@/catalog"
import ActivityCard from "@/components/ActivityCard"
import Filters from "@/components/Filters"
import {
  belongsToCategory,
  emptyCatalogFilters,
  matchesCatalogFilters,
} from "@/lib/activities"
import {
  activitiesLabel,
  matchesSearch,
  sortActivities,
  sortOptions,
  type SortOption,
} from "@/lib/search"
import "@/styles/search.css"
import { type Activity, type CatalogFilters } from "@/types"

type ActivitiesPageProps = {
  savedIds: string[]
  onToggle: (activity: Activity) => void
  onOpen: (activity: Activity) => void
  onBack: () => void
  onShowAll: () => void
  selectedCategory: string
  onCategoryChange: (category: string) => void
  onShowMap: (activities: Activity[], neighborhoods?: string[]) => void
  filters: CatalogFilters
  onFiltersChange: (filters: CatalogFilters) => void
}

export default function ActivitiesPage({
  savedIds,
  onToggle,
  onOpen,
  onBack,
  onShowAll,
  selectedCategory,
  onCategoryChange,
  onShowMap,
  filters,
  onFiltersChange,
}: ActivitiesPageProps) {
  const preferredOrder: Record<string, string[]> = {
    "Actividad física": ["Yoga", "Primeros pasos de Tango"],
    "Arte y Manualidades": ["Pintura", "Crochet", "Tejido"],
    Ciencia: ["Neurociencia cognitiva", "Cosmología y física", "Antropología"],
  }
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<SortOption>("suggested")
  const [lastCategory, setLastCategory] = useState(selectedCategory)

  // Al cambiar de categoría, la búsqueda empieza de cero.
  if (selectedCategory !== lastCategory) {
    setLastCategory(selectedCategory)
    setQuery("")
  }

  // Las que no están en el orden preferido van después, en el orden del catálogo.
  const orderRank = (name: string) => {
    const index = preferredOrder[selectedCategory]?.indexOf(name) ?? -1
    return index === -1 ? Number.MAX_SAFE_INTEGER : index
  }
  const searchedActivities = catalogActivities
    .filter((activity) => belongsToCategory(activity, selectedCategory))
    .filter((activity) => matchesSearch(activity, query))
    .sort((first, second) => orderRank(first.name) - orderRank(second.name))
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
      <section className="search-area">
        <p>Buscá tu actividad por nombre, barrio o institución.</p>
        <form
          className="search-box"
          role="search"
          onSubmit={(event) => event.preventDefault()}
        >
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            enterKeyHint="search"
            aria-label={`Buscar en ${selectedCategory}`}
            placeholder="Escribí acá tu actividad"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query ? (
            <button
              type="button"
              className="search-clear-button"
              onClick={() => setQuery("")}
              aria-label="Borrar búsqueda"
            >
              <span aria-hidden="true">×</span>
              Borrar
            </button>
          ) : (
            <span className="pin" aria-hidden="true">
              ⌾
            </span>
          )}
        </form>
      </section>
      <main className="activities-layout">
        <Filters
          expanded
          freeLabel="Sin costo"
          selectedCategory={selectedCategory}
          onCategoryChange={(category) =>
            category ? onCategoryChange(category) : onShowAll()
          }
          onBack={onBack}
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
        <section className="results">
          <div className="results-heading">
            <h1 aria-live="polite">
              {activitiesLabel(filteredActivities.length)}{" "}
              {filteredActivities.length === 1 ? "encontrada" : "encontradas"}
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
          <button
            className="active-filter"
            onClick={onShowAll}
            aria-label={`Quitar filtro ${selectedCategory}`}
          >
            {selectedCategory}
            <span>×</span>
          </button>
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
                <p>¿No está en {selectedCategory}?</p>
                <button type="button" onClick={onShowAll}>
                  Ver todas las actividades
                </button>
              </div>
            </div>
          ) : (
            <div className="cards-grid">
              {filteredActivities.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  saved={savedIds.includes(activity.id)}
                  onToggle={onToggle}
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
