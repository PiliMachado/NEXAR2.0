import { useState } from "react"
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
import ActivityChatPanel from "@/components/community/ActivityChatPanel"
import { activitySlug } from "@/lib/activityRoutes"
import { currentPerson, isPersonEnrolled, shareText, whatsappShareUrl } from "@/lib/community"
import { loadAccount } from "@/lib/storage"
import useCommunityVersion from "@/components/community/useCommunityVersion"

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

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="community-whatsapp-icon">
      <path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.3 20.7l4.4-1.1A8.8 8.8 0 1 0 12 3.2Z" />
      <path d="M9 8.3c.3-.2.7-.2.9.1l.8 1.6c.1.3 0 .6-.2.8l-.5.5c.5 1.2 1.4 2.1 2.6 2.7l.5-.5c.2-.2.5-.3.8-.2l1.6.7c.3.2.4.6.2.9-.5.9-1.4 1.4-2.4 1.1A7.6 7.6 0 0 1 8.1 10.7c-.3-1 .1-1.9.9-2.4Z" />
    </svg>
  )
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" />
    </svg>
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
  /** Ya no se usa: "Chatear" abre el chat del grupo de la actividad. */
  onChat?: () => void
  filters: CatalogFilters
  onFiltersChange: (filters: CatalogFilters) => void
  onCategoryChange: (category?: string) => void
  /** Moderador: nombre corto de la persona que anota ("María"). */
  actingFor?: string
}) {
  const [chatOpen, setChatOpen] = useState(false)
  useCommunityVersion()
  const me = currentPerson(loadAccount())
  const alreadyIn = me ? isPersonEnrolled(me.key, detail.activity.id) : false
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function"
  const shareLink = `${window.location.origin}${window.location.pathname}#/actividad/${activitySlug(detail.activity)}`
  const shareMessage = shareText(detail.activity, detail.detailSchedule, detail.detailPlace, shareLink)
  const isPaid = /^\$\s?[\d.]+/.test(detail.detailCost)
  const isConsult =
    detail.detailCost.includes("Consultar") || detail.activity.cost.includes("Consultar")
  const primaryLabel = isPaid
    ? actingFor
      ? `Pagar para ${actingFor}`
      : "Pagar actividad"
    : isConsult
      ? actingFor
        ? `Consultar precio para ${actingFor}`
        : "Consultar precio de la actividad"
      : actingFor
        ? `Anotar a ${actingFor}`
        : detail.cta
  // Ya anotada: el botón lleva al grupo en vez de volver a anotar.
  const mainLabel = alreadyIn
    ? actingFor
      ? `✓ Ya anotaste a ${actingFor} · Ver el grupo`
      : "✓ Ya te anotaste · Ver el grupo"
    : primaryLabel
  const mainAction = alreadyIn ? () => setChatOpen(true) : onPrimaryAction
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
            onClick={mainAction}
          >
            {mainLabel}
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
            {/* "Chatear" abre el grupo de la actividad (panel a la derecha). */}
            <button onClick={() => setChatOpen(true)} aria-haspopup="dialog">
              <img src="/assets/6a478.svg" alt="" />
              Chatear
            </button>
          </div>
          <div className={canNativeShare ? "community-share-actions two" : "community-share-actions"}>
            <a
              className="community-share-button whatsapp"
              href={whatsappShareUrl(shareMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon />
              Compartir por WhatsApp
            </a>
            {canNativeShare && (
              <button
                className="community-share-button"
                onClick={() => {
                  navigator
                    .share({ title: detail.activity.name, text: shareMessage, url: shareLink })
                    .catch(() => undefined)
                }}
              >
                <ShareIcon />
                Compartir…
              </button>
            )}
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
      {chatOpen && (
        <ActivityChatPanel
          activity={detail.activity}
          joinLabel={primaryLabel}
          onJoin={onPrimaryAction}
          onClose={() => setChatOpen(false)}
        />
      )}
    </main>
  )
}
