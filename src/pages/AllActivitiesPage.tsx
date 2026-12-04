import { catalogActivities } from "@/catalog"
import Filters from "@/components/Filters"
import ListingActivityCard from "@/components/ListingActivityCard"
import { matchesCatalogFilters } from "@/lib/activities"
import { type Activity, type CatalogFilters } from "@/types"

export default function AllActivitiesPage({
  onCategory,
  onOpen,
  onShowMap,
  filters,
  onFiltersChange,
}: {
  onCategory: (category: string) => void
  onOpen: (activity: Activity) => void
  onShowMap: (activities: Activity[], neighborhoods?: string[]) => void
  filters: CatalogFilters
  onFiltersChange: (filters: CatalogFilters) => void
}) {
  const filteredActivities = catalogActivities.filter((activity) =>
    matchesCatalogFilters(activity, filters),
  )

  return (
    <>
      <section className="all-search-area">
        <p>Busca tu actividad por nombre o por tu ubicacición.</p>
        <div className="all-search-actions">
          <div className="all-search-box">
            <img src="/assets/c1980.svg" alt="" />
            <input
              aria-label="Buscar actividades"
              placeholder="Escribe aquí tu actividad..."
            />
          </div>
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
              catalogActivities.filter((activity) =>
                matchesCatalogFilters(activity, mapFilters),
              ),
              neighborhoods,
            )
          }}
        />
        <section className="all-results">
          <div className="results-heading">
            <h1>{filteredActivities.length} actividades</h1>
            <span>Ordenar: Más cercanas</span>
          </div>
          <div className="all-cards-grid">
            {filteredActivities.map((activity) => (
              <ListingActivityCard
                key={activity.id}
                activity={activity}
                onOpen={onOpen}
              />
            ))}
          </div>
        </section>
      </main>
    </>
  )
}
