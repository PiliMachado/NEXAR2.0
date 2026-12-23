import { type ReactNode } from "react"
import VenueVideo from "@/components/institution/VenueVideo"
import {
  buildCostText,
  buildDateRangeText,
  buildPlaceText,
  buildScheduleDetail,
  cityLabel,
  type InstitutionActivityForm,
} from "@/lib/institutionActivities"

const kindLabels = {
  single: "Un solo día",
  course: "Curso con fecha de inicio y fin",
  ongoing: "Todo el año (sin fecha de fin)",
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="inst-review-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function Section({
  title,
  step,
  onEdit,
  children,
}: {
  title: string
  step: number
  onEdit: (step: number) => void
  children: ReactNode
}) {
  return (
    <section className="inst-review-section" aria-labelledby={`review-${step}`}>
      <div className="inst-review-heading">
        <h3 id={`review-${step}`}>{title}</h3>
        <button
          type="button"
          className="inst-edit-button"
          onClick={() => onEdit(step)}
          aria-label={`Editar ${title.toLocaleLowerCase("es")}`}
        >
          Editar
        </button>
      </div>
      <dl>{children}</dl>
    </section>
  )
}

export default function StepReview({
  form,
  onEdit,
}: {
  form: InstitutionActivityForm
  onEdit: (step: number) => void
}) {
  const dateRange = buildDateRangeText(form)
  return (
    <div className="inst-review">
      <Section title="Qué" step={0} onEdit={onEdit}>
        <Row label="Nombre">{form.name}</Row>
        <Row label="Categoría">
          {form.categories[0]}
          {form.categories.length > 1 && (
            <span className="inst-muted"> · también en {form.categories.slice(1).join(", ")}</span>
          )}
        </Row>
      </Section>

      <Section title="Cuándo" step={1} onEdit={onEdit}>
        <Row label="Tipo">{form.kind ? kindLabels[form.kind] : "—"}</Row>
        <Row label="Horario">{buildScheduleDetail(form)}</Row>
        {dateRange && form.kind !== "single" && <Row label="Fechas">{dateRange.replace(" / ", " al ")}</Row>}
      </Section>

      <Section title="Dónde" step={2} onEdit={onEdit}>
        <Row label="Modalidad">{form.modality === "virtual" ? "Virtual" : "Presencial"}</Row>
        <Row label="Lugar">{buildPlaceText(form)}</Row>
        {form.modality === "presencial" && (
          <Row label={form.outside ? "Ciudad" : "Barrio"}>
            {form.outside ? cityLabel(form) : form.neighborhood}
          </Row>
        )}
        {form.modality === "presencial" && (
          <>
            <Row label="Fotos del lugar">
              {(form.venuePhotos ?? []).length > 0 ? (
                <span className="inst-review-venue-photos">
                  {(form.venuePhotos ?? []).map((photo, index) => (
                    <img key={index} src={photo} alt={`Foto ${index + 1} del lugar`} />
                  ))}
                </span>
              ) : (
                <span className="inst-muted">Sin fotos</span>
              )}
            </Row>
            <Row label="Video del lugar">
              {form.venueVideoId ? (
                <VenueVideo id={form.venueVideoId} label="Video del lugar" />
              ) : (
                <span className="inst-muted">Sin video (es opcional)</span>
              )}
            </Row>
            <Row label="Quién lo ve">
              <span className="inst-muted">Las fotos y el video del lugar los ve solo Astur.</span>
            </Row>
          </>
        )}
      </Section>

      <Section title="Costo y cupos" step={3} onEdit={onEdit}>
        <Row label="Costo">
          {buildCostText(form)}
          {form.costType === "paid" && (
            <span className="inst-muted">
              {" "}
              · {form.paymentPeriod === "monthly" ? "cuota mensual" : "pago único"}
            </span>
          )}
        </Row>
        <Row label="Cupos">
          {form.spotsMode === "unlimited" ? "Sin límite" : `${form.spots} personas`}
        </Row>
      </Section>

      <Section title="Foto y descripción" step={4} onEdit={onEdit}>
        <Row label="Foto">
          {form.image && <img className="inst-review-photo" src={form.image} alt="Foto elegida" />}
        </Row>
        <Row label="Descripción">
          {form.description.trim() || <span className="inst-muted">Sin descripción</span>}
        </Row>
      </Section>
    </div>
  )
}
