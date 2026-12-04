import HomeActivityCard from "@/components/HomeActivityCard"
import { homeActivities, homeCategories } from "@/data/home"

export default function HomePage({
  onViewAll,
  onCategory,
  onOpen,
}: {
  onViewAll: () => void
  onCategory: (category: string) => void
  onOpen: (name: string) => void
}) {
  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-copy">
          <img src="/assets/d14c8.png" alt="Nexar" />
          <h1>Espacios y actividades para personas mayores en Uruguay</h1>
        </div>
        <div className="home-search">
          <img src="/assets/a6040.svg" alt="" />
          <input
            aria-label="Buscar actividades"
            placeholder="Escribe aquí tu actividad"
            onKeyDown={(event) => {
              if (event.key === "Enter") onViewAll()
            }}
          />
        </div>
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
          <button onClick={onViewAll}>Ver todas las actividades →</button>
        </div>
        <div className="home-cards">
          {homeActivities.map((activity) => (
            <HomeActivityCard
              key={activity.id}
              activity={activity}
              onOpen={() => onOpen(activity.name)}
            />
          ))}
        </div>
      </section>
    </main>
  )
}
