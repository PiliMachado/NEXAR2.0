import { institutionActivityExtra } from "@/lib/institutionActivities"
import { activityDetails, type ActivityDetail } from "@/activityDetails"
import { activityDescriptions } from "@/activityDescriptions"
import { documentedActivities } from "@/catalog"
import CapacityBadge, { CapacityFullNotice } from "@/components/CapacityBadge"
import Filters from "@/components/Filters"
import ListingActivityCard from "@/components/ListingActivityCard"
import { BookmarkIcon } from "@/components/icons"
import { artsSimilarActivities, defaultSimilarActivities } from "@/data/similarActivities"
import { activityDateRange } from "@/data/activityDates"
import { activityTestimonials } from "@/data/testimonials"
import {
  getActivityNeighborhood,
  isMontevideoActivity,
} from "@/lib/activities"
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

// "cerca del Centro", "cerca de Pocitos": algunos barrios se nombran con artículo.
const neighborhoodsWithArticle = ["Centro", "Cordón", "Prado", "Parque Rodó", "Parque Batlle"]

function nearNeighborhood(neighborhood: string) {
  return neighborhoodsWithArticle.includes(neighborhood)
    ? `del ${neighborhood}`
    : `de ${neighborhood}`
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
  onChat,
  filters,
  onFiltersChange,
  onCategoryChange,
  actingFor,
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
  onChat?: () => void
  filters: CatalogFilters
  onFiltersChange: (filters: CatalogFilters) => void
  onCategoryChange: (category?: string) => void
  /** Moderador: nombre corto de la persona que anota ("María"). */
  actingFor?: string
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
  const testimonial = activityTestimonials[detail.activity.id]
  const similarIntro = isMontevideoActivity(detail.activity)
    ? `Otras propuestas cerca ${nearNeighborhood(getActivityNeighborhood(detail.activity))} para seguir explorando.`
    : `Otras propuestas de ${detail.activity.category} para seguir explorando.`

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
            referrerPolicy="no-referrer"
          />
          {institutionActivityExtra(detail.activity.id)?.photoCredit && (
            <p className="detail-photo-credit">
              {institutionActivityExtra(detail.activity.id)?.photoCredit}
            </p>
          )}
          <div className="detail-intro">
            <span>{detail.activity.category}</span>
            <h1>{detail.activity.name}</h1>
            <p>
              {institutionActivityExtra(detail.activity.id)
                ? detail.description
                : (activityDescriptions[detail.activity.name] ?? detail.description)}
            </p>
          </div>
          {testimonial && (
            <div className="detail-comments">
              <h2>Comentarios de otros mediadores</h2>
              <div>
                <img src="/assets/71355.svg" alt="" />
                <p>
                  “{testimonial.quote}”
                  <strong>{testimonial.author}</strong>
                </p>
              </div>
            </div>
          )}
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
            {activityDateRange(detail.activity.id)}
          </DetailFact>
          <DetailFact icon="/assets/72cd1.svg" label="Costo">
            {detail.detailCost}
          </DetailFact>
          <CapacityBadge activity={detail.activity} variant="detail" />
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
              ? actingFor
                ? `Pagar para ${actingFor}`
                : "Pagar actividad"
              : detail.detailCost.includes("Consultar") ||
                  detail.activity.cost.includes("Consultar")
                ? actingFor
                  ? `Consultar precio para ${actingFor}`
                  : "Consultar precio de la actividad"
                : actingFor
                  ? `Anotar a ${actingFor}`
                  : detail.cta}
          </button>
          <CapacityFullNotice activity={detail.activity} />
          {detail.verificationAfterCta && <VerificationBadge />}
          <div className="detail-secondary-actions">
            <button
              className={saved ? "saved" : ""}
              onClick={() => onToggle(detail.activity)}
            >
              <BookmarkIcon filled={saved} />
              {saved ? "Guardado" : "Guardar"}
            </button>
            {/* "Chatear" abre la consulta si App la conecta; si no, sigue el flujo principal. */}
            <button onClick={onChat ?? onPrimaryAction}>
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
            <p>{similarIntro}</p>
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
