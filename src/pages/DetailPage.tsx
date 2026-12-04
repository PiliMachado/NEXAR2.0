import { activityDetails, type ActivityDetail } from "@/activityDetails"
import { activityDescriptions } from "@/activityDescriptions"
import { documentedActivities } from "@/catalog"
import Filters from "@/components/Filters"
import ListingActivityCard from "@/components/ListingActivityCard"
import { BookmarkIcon } from "@/components/icons"
import { artsSimilarActivities, defaultSimilarActivities } from "@/data/similarActivities"
import { activityDateRange } from "@/lib/activities"
import { type Activity, type CatalogFilters } from "@/types"

function DetailFact({
  icon,
  label,
  children,
}: {
  icon: string
  label: string
  children: string
}) {
  return (
    <div className="detail-fact">
      <span className="detail-fact-icon">
        <img src={icon} alt="" />
      </span>
      <div>
        <strong>{label}</strong>
        <p>{children}</p>
      </div>
    </div>
  )
}

function VerificationBadge() {
  return (
    <div className="detail-verification">
      <img src="/assets/2787e.svg" alt="" />
      <span>Institución verificada por Astur</span>
    </div>
  )
}

export default function DetailPage({
  detail,
  saved,
  onBack,
  onHome,
  onShowAll,
  onOpen,
  onToggle,
  onShowMap,
  onShowActivityMap,
  onPrimaryAction,
  filters,
  onFiltersChange,
  onCategoryChange,
}: {
  detail: ActivityDetail
  saved: boolean
  onBack: () => void
  onHome: () => void
  onShowAll: () => void
  onOpen: (activity: Activity) => void
  onToggle: (activity: Activity) => void
  onShowMap: (neighborhoods?: string[]) => void
  onShowActivityMap: () => void
  onPrimaryAction: () => void
  filters: CatalogFilters
  onFiltersChange: (filters: CatalogFilters) => void
  onCategoryChange: (category?: string) => void
}) {
  const isArts = detail.activity.category === "Arte y Manualidades"
  const similar = (
    isArts ? artsSimilarActivities : defaultSimilarActivities
  ).map((activity) => {
    if (detail.activity.name === "Pintura" && activity.name === "Pintura") {
      // En la ficha de Pintura no se sugiere Pintura: se muestra Tejido real.
      return (
        documentedActivities.find((item) => item.name === "Tejido") ?? activity
      )
    }
    if (detail.activity.name === "Yoga" && activity.name === "Yoga") {
      return activityDetails[0].activity
    }
    if (
      detail.activity.name === "Primeros pasos de Tango" &&
      activity.name === "Primeros pasos de Tango"
    ) {
      return activityDetails[0].activity
    }
    return activity
  })

  return (
    <main className="detail-page">
      <div className="detail-breadcrumb">
        <button className="detail-back" onClick={onBack}>
          <img src="/assets/b1bb5.svg" alt="" />
          Volver
        </button>
        <button className="detail-home" onClick={onHome}>
          Inicio
        </button>
        <span>/</span>
        <button
          className="detail-category"
          onClick={() => onCategoryChange(detail.activity.category)}
        >
          {detail.activity.category}
        </button>
        <span>/</span>
        <strong>{detail.activity.name}</strong>
      </div>

      <div className="detail-layout">
        <Filters
          expanded
          onShowMap={onShowMap}
          filters={filters}
          onFiltersChange={onFiltersChange}
          onCategoryChange={onCategoryChange}
          freeLabel={
            detail.activity.name === "Taichi y meditación"
              ? "Gratis"
              : "Sin costo"
          }
        />
        <section className="detail-information">
          <img
            className="detail-hero"
            src={detail.activity.image}
            alt={detail.activity.name}
          />
          <div className="detail-intro">
            <span>{detail.activity.category}</span>
            <h1>{detail.activity.name}</h1>
            <p>{activityDescriptions[detail.activity.name] ?? detail.description}</p>
          </div>
          <div className="detail-comments">
            <h2>Comentarios de otros mediadores</h2>
            <div>
              <img src="/assets/71355.svg" alt="" />
              <p>
                “Mi mamá va hace tres meses y le encantó, el grupo es muy
                cálido”
                <strong>Mariana, mediadora</strong>
              </p>
            </div>
          </div>
        </section>

        <aside className="detail-location">
          <button
            className="detail-map"
            onClick={onShowActivityMap}
            aria-label={`Abrir mapa con la ubicación de ${detail.activity.name}`}
          >
            <img src="/assets/11810.svg" alt="" />
            <span>
              <img src="/assets/21fb6.svg" alt="" />
            </span>
            <strong>Ver ubicación</strong>
          </button>
          <DetailFact icon="/assets/931a5.svg" label="Lugar y dirección">
            {detail.detailPlace}
          </DetailFact>
          <DetailFact icon="/assets/f479e.svg" label="Horario">
            {detail.detailSchedule}
          </DetailFact>
          <DetailFact icon="/assets/calendar-range.svg" label="Comienzo / Fin">
            {activityDateRange(detail.activity.name)}
          </DetailFact>
          <DetailFact icon="/assets/72cd1.svg" label="Costo">
            {detail.detailCost}
          </DetailFact>
          {!detail.verificationAfterCta && <VerificationBadge />}
          <button
            className={
              detail.ctaTone === "olive"
                ? "detail-primary olive"
                : "detail-primary"
            }
            onClick={onPrimaryAction}
          >
            {/^\$\s?[\d.]+/.test(detail.detailCost)
              ? "Pagar actividad"
              : detail.detailCost.includes("Consultar") ||
                  detail.activity.cost.includes("Consultar")
                ? "Consultar precio de la actividad"
                : detail.cta}
          </button>
          {detail.verificationAfterCta && <VerificationBadge />}
          <div className="detail-secondary-actions">
            <button
              className={saved ? "saved" : ""}
              onClick={() => onToggle(detail.activity)}
            >
              <BookmarkIcon filled={saved} />
              {saved ? "Guardado" : "Guardar"}
            </button>
            {/* Prototipo: "Chatear" inicia el mismo flujo que el botón principal. */}
            <button onClick={onPrimaryAction}>
              <img src="/assets/6a478.svg" alt="" />
              Chatear
            </button>
          </div>
        </aside>
      </div>

      <section className="detail-similar">
        <div className="detail-similar-heading">
          <div>
            <h2>Actividades similares</h2>
            <p>
              Otras propuestas cerca de La Blanqueada para seguir explorando.
            </p>
          </div>
          <button onClick={onShowAll}>Ver todas las actividades →</button>
        </div>
        <div className="detail-similar-grid">
          {similar.map((activity) => (
            <ListingActivityCard
              key={activity.id}
              activity={activity}
              onOpen={onOpen}
            />
          ))}
        </div>
      </section>
    </main>
  )
}
