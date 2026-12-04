import { useState } from "react"
import HomeActivityCard from "@/components/HomeActivityCard"
import { homeActivities, homeCategories } from "@/data/home"
import "@/styles/search.css"

export default function HomePage({
  onViewAll,
  onCategory,
  onOpen,
}: {
  // Recibe el texto buscado; sin argumento abre todas las actividades.
  onViewAll: (query?: string) => void
  onCategory: (category: string) => void
  onOpen: (name: string, place?: string) => void
}) {
  const [query, setQuery] = useState("")

  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-copy">
          <img src="/assets/d14c8.png" alt="Nexar" />
          <h1>Espacios y actividades para personas mayores en Uruguay</h1>
        </div>
        <form
          className="home-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            onViewAll(query.trim())
          }}
        >
          <img src="/assets/a6040.svg" alt="" />
          <input
            type="search"
            enterKeyHint="search"
            aria-label="Buscar actividades"
            placeholder="Escribí acá tu actividad"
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
        <div className="category-chips" aria-label="Categorías de actividades">
          {homeCategories.map((category) => (
            <button
              key={category.label}
              onClick={() => onCategory(category.label)}
            >
              <span>
                <img src={`/assets/${category.icon}`} alt="" />
              </span>
              {category.label}
            </button>
          ))}
        </div>
      </section>
      <section className="home-activities">
        <div className="home-section-heading">
          <div>
            <h2>Actividades que podrían gustarte&nbsp;&nbsp;</h2>
            <p>Propuestas abiertas para aprender, moverte y encontrarte.</p>
          </div>
          <button onClick={() => onViewAll()}>Ver todas las actividades →</button>
        </div>
        <div className="home-cards">
          {homeActivities.map((activity) => (
            <HomeActivityCard
              key={activity.id}
              activity={activity}
              onOpen={() => onOpen(activity.name, activity.place)}
            />
          ))}
        </div>
      </section>
    </main>
  )
}
