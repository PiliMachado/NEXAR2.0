import { useState, type ReactNode } from "react"
import AddressMap from "@/components/institution/AddressMap"
import { kindNames, StatusTag } from "@/components/institution/InstitutionActivityStrip"
import VenueVideo from "@/components/institution/VenueVideo"
import {
  activityStatus,
  buildCostText,
  buildDateRangeText,
  buildPlaceText,
  buildScheduleDetail,
  cityLabel,
  institutionDisplayName,
  type InstitutionActivity,
} from "@/lib/institutionActivities"
import { findInstitutionContact } from "@/lib/verification"

function formatWhen(iso?: string) {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleString("es-UY", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="admin-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

/** Tarjeta de revisión: todo lo que cargó la institución, con fotos y video del lugar. */
export default function AdminActivityCard({
  activity,
  onApprove,
  onReject,
  onZoom,
}: {
  activity: InstitutionActivity
  onApprove: () => void
  onReject: () => void
  onZoom: (src: string, alt: string) => void
}) {
  const [showMap, setShowMap] = useState(false)
  const { details } = activity
  const status = activityStatus(activity)
  const contact = findInstitutionContact(activity.institution)
  const venuePhotos = details.venuePhotos ?? []
  const dateRange = buildDateRangeText(details)
  const point: [number, number] | null =
    details.lat != null && details.lon != null ? [details.lat, details.lon] : null
  const place = buildPlaceText(details) || activity.place
  const area = details.outside ? cityLabel(details) : details.neighborhood ?? ""
  const titleId = `admin-${activity.id}`
  const whatsapp = contact?.phone?.replace(/\D/g, "")

  return (
    <article className={`admin-card status-${status}`} aria-labelledby={titleId}>
      <header className="admin-card-head">
        <div className="admin-card-tags">
          <StatusTag status={status} />
          {details.kind && <span className="inst-kind-tag">{kindNames[details.kind]}</span>}
        </div>
        <p className="admin-card-dates">
          {activity.submittedAt || activity.createdAt
            ? `Enviada el ${formatWhen(activity.submittedAt ?? activity.createdAt)}`
            : ""}
          {activity.reviewedAt && status !== "pending" && ` · Revisada el ${formatWhen(activity.reviewedAt)}`}
        </p>
      </header>

      <div className="admin-card-body">
        <div className="admin-card-main">
          <p className="admin-card-category">
            {activity.category}
            {details.extraCategories?.length ? ` · también en ${details.extraCategories.join(", ")}` : ""}
          </p>
          <h3 id={titleId}>{activity.name}</h3>

          {status === "rejected" && activity.reviewNote && (
            <p className="admin-card-note">
              <strong>Motivo enviado:</strong> {activity.reviewNote}
            </p>
          )}

          <section className="admin-institution" aria-label="Institución">
            <p className="admin-institution-name">{institutionDisplayName(activity.institution)}</p>
            {contact ? (
              <dl>
                {contact.responsibleName && <Row label="Responsable">{contact.responsibleName}</Row>}
                {contact.email && (
                  <Row label="Correo">
                    <a href={`mailto:${contact.email}`}>{contact.email}</a>
                  </Row>
                )}
                {contact.phone && (
                  <Row label="Teléfono">
                    <a href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>
                    {whatsapp && whatsapp.length >= 8 && (
                      <>
                        {" · "}
                        <a
                          href={`https://wa.me/598${whatsapp.replace(/^0/, "")}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          WhatsApp
                        </a>
                      </>
                    )}
                  </Row>
                )}
                {contact.nexarUser && <Row label="Usuario">{contact.nexarUser}</Row>}
              </dl>
            ) : (
              <p className="admin-muted">
                No hay datos de contacto de esta institución en este dispositivo.
              </p>
            )}
          </section>

          <dl className="admin-details">
            <Row label="Cuándo">
              {buildScheduleDetail(details) || activity.schedule}
              {dateRange && details.kind !== "single" && (
                <span className="admin-muted"> · {dateRange.replace(" / ", " al ")}</span>
              )}
            </Row>
            <Row label="Dónde">
              {details.modality === "virtual" ? "Virtual · " : ""}
              {place || "Sin lugar"}
              {details.modality === "presencial" && area && !place.endsWith(area) && (
                <span className="admin-muted"> · {area}</span>
              )}
            </Row>
            <Row label="Costo">
              {buildCostText(details) || activity.cost}
              {details.costType === "paid" && (
                <span className="admin-muted">
                  {" "}
                  · {details.paymentPeriod === "monthly" ? "cuota mensual" : "pago único"}
                </span>
              )}
            </Row>
            <Row label="Cupos">
              {details.spotsMode === "unlimited" ? "Sin límite" : `${details.spots} personas`}
            </Row>
            <Row label="Descripción">
              {details.description.trim() || <span className="admin-muted">Sin descripción</span>}
            </Row>
          </dl>

          {details.modality === "presencial" && (
            <div className="admin-map">
              {point ? (
                <>
                  <button
                    type="button"
                    className="inst-secondary-button"
                    aria-expanded={showMap}
                    onClick={() => setShowMap(!showMap)}
                  >
                    {showMap ? "Ocultar mapa" : "Ver en el mapa"}
                  </button>
                  {showMap && (
                    <AddressMap
                      point={point}
                      onPick={() => undefined}
                      label={`Ubicación marcada por la institución: ${place}`}
                    />
                  )}
                </>
              ) : (
                <p className="admin-muted">Sin punto en el mapa: verificá con la dirección.</p>
              )}
            </div>
          )}
        </div>

        <div className="admin-card-media">
          <div className="admin-media-block">
            <p className="admin-media-title">Foto de la actividad</p>
            {activity.image ? (
              <button
                type="button"
                className="admin-photo-button main"
                onClick={() => onZoom(activity.image, `Foto de ${activity.name}`)}
                aria-label={`Ampliar la foto de ${activity.name}`}
              >
                <img src={activity.image} alt="" referrerPolicy="no-referrer" />
              </button>
            ) : (
              <p className="admin-muted">Sin foto</p>
            )}
            {details.imageCredit && <p className="admin-muted small">{details.imageCredit}</p>}
          </div>

          {details.modality === "presencial" && (
            <>
              <div className="admin-media-block">
                <p className="admin-media-title">
                  Fotos del lugar <span className="admin-muted">({venuePhotos.length})</span>
                </p>
                {venuePhotos.length > 0 ? (
                  <div className="admin-venue-photos">
                    {venuePhotos.map((photo, index) => (
                      <button
                        key={index}
                        type="button"
                        className="admin-photo-button"
                        onClick={() => onZoom(photo, `Foto ${index + 1} del lugar`)}
                        aria-label={`Ampliar la foto ${index + 1} del lugar`}
                      >
                        <img src={photo} alt="" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="admin-muted">La institución no subió fotos del lugar.</p>
                )}
              </div>
              <div className="admin-media-block">
                <p className="admin-media-title">Video del lugar</p>
                {details.venueVideoId ? (
                  <VenueVideo id={details.venueVideoId} label={`Video del lugar de ${activity.name}`} />
                ) : (
                  <p className="admin-muted">Sin video.</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="admin-card-actions">
        {status !== "rejected" && (
          <button type="button" className="inst-secondary-button big danger" onClick={onReject}>
            <span aria-hidden="true">✕</span> {status === "approved" ? "Despublicar (no aprobar)" : "No aprobar"}
          </button>
        )}
        {status !== "approved" && (
          <button type="button" className="inst-primary-button big" onClick={onApprove}>
            <span aria-hidden="true">✓</span> Aprobar y publicar
          </button>
        )}
      </div>
    </article>
  )
}
