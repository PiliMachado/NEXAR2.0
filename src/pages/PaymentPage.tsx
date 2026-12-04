import { type ActivityDetail } from "@/activityDetails"
import FlowBreadcrumbs from "@/components/FlowBreadcrumbs"

export default function PaymentPage({
  detail,
  onConfirm,
}: {
  detail: ActivityDetail
  onConfirm: () => void
}) {
  const price = detail.detailCost

  return (
    <main className="payment-page">
      <FlowBreadcrumbs activity={detail.activity} current="Pago" />
      <div className="payment-layout">
        <aside className="payment-summary">
          <img
            className="payment-activity-photo"
            src={detail.activity.image}
            alt={detail.activity.name}
          />
          <div className="payment-activity-heading">
            <span>{detail.activity.category}</span>
            <h1>{detail.activity.name}</h1>
          </div>
          <div className="payment-details">
            <p>
              <img src="/assets/df985.svg" alt="" />
              {detail.detailSchedule}
            </p>
            <p>
              <img src="/assets/400dc.svg" alt="" />
              {detail.detailPlace}
            </p>
            <p>
              <img src="/assets/4aa83.svg" alt="" />
              {detail.activity.institution}
            </p>
          </div>
          <div className="payment-cost">
            <span>Costo mensual</span>
            <strong>{price}</strong>
          </div>
        </aside>

        <form
          className="payment-form"
          onSubmit={(event) => {
            event.preventDefault()
            onConfirm()
          }}
        >
          <h2>Confirmar y pagar</h2>
          <div className="payment-tabs">
            <button type="button">Mercado Pago</button>
            <button type="button" className="active">
              Tarjeta de crédito o débito
            </button>
          </div>
          <div className="payment-fields">
            <label>
              Nombre en la tarjeta
              <input
                autoComplete="cc-name"
                placeholder="Como figura en la tarjeta"
                required
              />
            </label>
            <label>
              Número de tarjeta
              <input
                autoComplete="cc-number"
                inputMode="numeric"
                placeholder="0000 0000 0000 0000"
                minLength={12}
                required
              />
            </label>
            <div>
              <label>
                Vencimiento
                <input
                  autoComplete="cc-exp"
                  inputMode="numeric"
                  placeholder="MM / AA"
                  required
                />
              </label>
              <label>
                CVV
                <input
                  autoComplete="cc-csc"
                  inputMode="numeric"
                  placeholder="123"
                  minLength={3}
                  maxLength={4}
                  required
                />
              </label>
            </div>
            <label>
              Documento CI
              <input inputMode="numeric" placeholder="1.234.567-8" required />
            </label>
          </div>
          <div className="payment-pricing">
            <p>
              <span>Subtotal</span>
              <span>{price}</span>
            </p>
            <p>
              <strong>Total a pagar</strong>
              <strong>{price}</strong>
            </p>
          </div>
          <div className="payment-submit">
            <button type="submit">Confirmar pago</button>
            <span>
              <img src="/assets/dc063.svg" alt="" />
              Pago procesado de forma segura por Nexar
            </span>
          </div>
        </form>
      </div>
    </main>
  )
}
