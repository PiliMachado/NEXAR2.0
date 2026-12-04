import { documentedActivities } from "@/catalog"
import ActivityCard from "@/components/ActivityCard"
import Filters from "@/components/Filters"
import { matchesCatalogFilters } from "@/lib/activities"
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
  const filteredActivities = documentedActivities
    .filter((activity) => activity.category === selectedCategory)
    .filter((activity) => matchesCatalogFilters(activity, filters))
    .sort(
      (first, second) =>
        (preferredOrder[selectedCategory]?.indexOf(first.name) ?? 0) -
        (preferredOrder[selectedCategory]?.indexOf(second.name) ?? 0),
    )

  return (
    <>
      <section className="search-area">
        <p>Buscá tu actividad por nombre o por tu ubicación.</p>
        <div className="search-box">
          <span>⌕</span>
          <input
            aria-label="Buscar actividades"
            placeholder="Escribe aquí tu actividad"
          />
          <span className="pin">⌾</span>
        </div>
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
              documentedActivities.filter(
                (activity) =>
                  activity.category === selectedCategory &&
                  matchesCatalogFilters(activity, mapFilters),
              ),
              neighborhoods,
            )
          }}
        />
        <section className="results">
          <div className="results-heading">
            <h1>{filteredActivities.length} actividades encontradas</h1>
            <span>Ordenar: Más cercanas</span>
          </div>
          <button
            className="active-filter"
            onClick={onShowAll}
            aria-label={`Quitar filtro ${selectedCategory}`}
          >
            {selectedCategory}
            <span>×</span>
          </button>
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
        </section>
      </main>
    </>
  )
}
