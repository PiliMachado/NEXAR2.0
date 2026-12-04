import { useState, type ChangeEvent } from "react"
import { type ActivityDetail } from "@/activityDetails"
import FlowBreadcrumbs from "@/components/FlowBreadcrumbs"

type PaymentMethod = "mercadopago" | "card"
type CardField = "name" | "number" | "expiry" | "cvv" | "ci"
type CardValues = Record<CardField, string>

const emptyCard: CardValues = { name: "", number: "", expiry: "", cvv: "", ci: "" }
const errorBorder = { borderColor: "#9B3D31" }

function onlyDigits(value: string) {
  return value.replace(/\D/g, "")
}

// 4111111111111111 → "4111 1111 1111 1111"
function formatCardNumber(value: string) {
  return onlyDigits(value)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ")
}

// 1228 → "12/28"
function formatExpiry(value: string) {
  const digits = onlyDigits(value).slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

function validateCard(values: CardValues): CardValues {
  const errors = { ...emptyCard }

  if (!values.name.trim()) {
    errors.name = "Escribí el nombre como figura en la tarjeta."
  }

  const number = values.number.replace(/\s/g, "")
  if (!number) {
    errors.number = "Escribí el número de la tarjeta."
  } else if (!/^\d+$/.test(number)) {
    errors.number = "El número de tarjeta lleva solo números."
  } else if (number.length < 13 || number.length > 19) {
    errors.number = "Revisá el número: tiene que tener entre 13 y 19 números."
  }

  const expiry = values.expiry.match(/^(\d{2})\/(\d{2})$/)
  if (!values.expiry) {
    errors.expiry = "Escribí el vencimiento (MM/AA)."
  } else if (!expiry) {
    errors.expiry = "Escribilo como MM/AA, por ejemplo 08/27."
  } else {
    const month = Number(expiry[1])
    const year = 2000 + Number(expiry[2])
    const now = new Date()
    const thisYear = now.getFullYear()
    const thisMonth = now.getMonth() + 1
    if (month < 1 || month > 12) {
      errors.expiry = "El mes tiene que ir del 01 al 12."
    } else if (year < thisYear || (year === thisYear && month < thisMonth)) {
      errors.expiry = "Esta tarjeta ya está vencida."
    } else if (year > thisYear + 20) {
      errors.expiry = "Revisá el año de vencimiento."
    }
  }

  if (!values.cvv) {
    errors.cvv = "Escribí el código de seguridad."
  } else if (!/^\d{3,4}$/.test(values.cvv)) {
    errors.cvv = "El CVV tiene 3 o 4 números."
  }

  const ci = values.ci.replace(/[.\-\s]/g, "")
  if (!values.ci.trim()) {
    errors.ci = "Escribí tu cédula de identidad."
  } else if (!/^\d{7,8}$/.test(ci)) {
    errors.ci = "Revisá la cédula: tiene que tener 7 u 8 números."
  }

  return errors
}

function FieldError({ id, message }: { id: string; message: string }) {
  if (!message) return null
  return (
    <span id={id} className="registration-error" role="alert">
      {message}
    </span>
  )
}

/** Charlas de fecha única ($1.500) se pagan una vez; los cursos ($6.000) son mensuales. */
function paymentLabel(price: string) {
  return price.includes("6.000") ? "Cuota mensual (primer mes)" : "Pago único"
}

export default function PaymentPage({
  detail,
  onConfirm,
}: {
  detail: ActivityDetail
  onConfirm: () => void
}) {
  const price = detail.detailCost
  const [method, setMethod] = useState<PaymentMethod>("card")
  const [values, setValues] = useState<CardValues>(emptyCard)
  const [errors, setErrors] = useState<CardValues>(emptyCard)

  function update(field: CardField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: "" }))
  }

  function fieldProps(field: CardField) {
    const errorId = `payment-${field}-error`
    return {
      name: field,
      value: values[field],
      "aria-invalid": Boolean(errors[field]),
      "aria-describedby": errors[field] ? errorId : undefined,
      style: errors[field] ? errorBorder : undefined,
    }
  }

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
            <span>{paymentLabel(price)}</span>
            <strong>{price}</strong>
          </div>
        </aside>

        <form
          className="payment-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (method === "mercadopago") {
              onConfirm()
              return
            }
            const nextErrors = validateCard(values)
            setErrors(nextErrors)
            const firstInvalid = (Object.keys(nextErrors) as CardField[]).find(
              (field) => nextErrors[field],
            )
            if (firstInvalid) {
              event.currentTarget
                .querySelector<HTMLElement>(`[name="${firstInvalid}"]`)
                ?.focus()
              return
            }
            onConfirm()
          }}
        >
          <h2>Confirmar y pagar</h2>
          <div className="payment-tabs">
            <button
              type="button"
              className={method === "mercadopago" ? "active" : undefined}
              aria-pressed={method === "mercadopago"}
              onClick={() => setMethod("mercadopago")}
            >
              Mercado Pago
            </button>
            <button
              type="button"
              className={method === "card" ? "active" : undefined}
              aria-pressed={method === "card"}
              onClick={() => setMethod("card")}
            >
              Tarjeta de crédito o débito
            </button>
          </div>
          {method === "mercadopago" ? (
            <div className="payment-fields">
              <p className="m-0 text-base leading-relaxed text-[#667078]">
                Vas a ser redirigido a Mercado Pago para completar el pago.
              </p>
            </div>
          ) : (
            <div className="payment-fields">
              <label>
                Nombre en la tarjeta
                <input
                  {...fieldProps("name")}
                  autoComplete="cc-name"
                  placeholder="Como figura en la tarjeta"
                  required
                  onChange={(event) => update("name", event.target.value)}
                />
                <FieldError id="payment-name-error" message={errors.name} />
              </label>
              <label>
                Número de tarjeta
                <input
                  {...fieldProps("number")}
                  autoComplete="cc-number"
                  inputMode="numeric"
                  placeholder="0000 0000 0000 0000"
                  required
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    update("number", formatCardNumber(event.target.value))
                  }
                />
                <FieldError id="payment-number-error" message={errors.number} />
              </label>
              <div>
                <label>
                  Vencimiento
                  <input
                    {...fieldProps("expiry")}
                    autoComplete="cc-exp"
                    inputMode="numeric"
                    placeholder="MM/AA"
                    required
                    onChange={(event) =>
                      update("expiry", formatExpiry(event.target.value))
                    }
                  />
                  <FieldError
                    id="payment-expiry-error"
                    message={errors.expiry}
                  />
                </label>
                <label>
                  CVV
                  <input
                    {...fieldProps("cvv")}
                    autoComplete="cc-csc"
                    inputMode="numeric"
                    placeholder="123"
                    maxLength={4}
                    required
                    onChange={(event) =>
                      update("cvv", onlyDigits(event.target.value).slice(0, 4))
                    }
                  />
                  <FieldError id="payment-cvv-error" message={errors.cvv} />
                </label>
              </div>
              <label>
                Documento CI
                <input
                  {...fieldProps("ci")}
                  inputMode="numeric"
                  placeholder="1.234.567-8"
                  required
                  onChange={(event) =>
                    update(
                      "ci",
                      event.target.value.replace(/[^\d.\-]/g, "").slice(0, 11),
                    )
                  }
                />
                <FieldError id="payment-ci-error" message={errors.ci} />
              </label>
            </div>
          )}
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
