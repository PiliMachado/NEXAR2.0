import { type ActivityDetail } from "@/activityDetails"
import FlowBreadcrumbs from "@/components/FlowBreadcrumbs"

export default function PaymentConfirmationPage({
  detail,
  onHome,
  actingFor,
}: {
  detail: ActivityDetail
  onHome: () => void
  /** Nombre de la persona mayor si paga un moderador. */
  actingFor?: string
}) {
  const price = detail.detailCost
  const institution = detail.activity.institution.replace(/\s*·\s*Verificada$/, "")
  const isVirtual = /zoom|virtual|whatsapp/i.test(detail.detailPlace)

  function downloadReceipt() {
    const receipt = [
      "NEXAR · Comprobante de pago",
      detail.activity.name,
      detail.detailSchedule,
      detail.detailPlace,
      `Total abonado: ${price}`,
      `Institución: ${institution}`,
    ].join("\n")
    const url = URL.createObjectURL(
      new Blob([receipt], { type: "text/plain;charset=utf-8" }),
    )
    const link = document.createElement("a")
    link.href = url
    link.download = `comprobante-${detail.activity.id}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="confirmation-page">
      <FlowBreadcrumbs activity={detail.activity} current="Confirmación" />
      <section className="confirmation-card">
        <div className="confirmation-heading">
          <span>
            <img src="/assets/2468c.svg" alt="" />
          </span>
          <h1>{actingFor ? `¡Listo, ${actingFor} ya es parte!` : "¡Listo, ya sos parte!"}</h1>
          <p>
            Tu pago se procesó con éxito. Anotate el día y la hora, porque a
            partir de ahora vas a estar nexeando con gente que también quiere
            sumar vínculos nuevos.
          </p>
        </div>
        <article className="confirmation-activity">
          <img src={detail.activity.image} alt="" />
          <div>
            <div className="confirmation-badges">
              <span>{detail.activity.category}</span>
              <span>✓ Pagado</span>
            </div>
            <h2>{detail.activity.name}</h2>
            <p>
              <img src="/assets/17137.svg" alt="" />
              {detail.detailSchedule}
            </p>
            <p>
              <img src="/assets/7cb92.svg" alt="" />
              {detail.detailPlace}
            </p>
            <div className="confirmation-amount">
              <span>Monto total abonado</span>
              <strong>{price}</strong>
            </div>
          </div>
        </article>
        <div className="confirmation-actions">
          <button onClick={onHome}>Volver al inicio</button>
          <button onClick={downloadReceipt}>Descargar comprobante</button>
          <div>
            <img src="/assets/4aa83.svg" alt="" />
            <span>
              <strong>Qué hacer ahora:</strong>{" "}
              {isVirtual
                ? "conectate 10 minutos antes del inicio y tené tu cédula a mano."
                : `presentate en ${detail.detailPlace} 10 minutos antes del inicio, con tu cédula de identidad.`}{" "}
              Si tenés dudas, consultá a {institution}.
            </span>
          </div>
          <div>
            <img src="/assets/0b54a.svg" alt="" />
            Te mandamos la confirmación por email y por WhatsApp, para que la
            tengas a mano.
          </div>
        </div>
      </section>
    </main>
  )
}
