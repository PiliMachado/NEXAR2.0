import Chip from "@/components/institution/Chip"
import Field from "@/components/institution/Field"
import { StepperControl } from "@/components/institution/TimeControls"
import { type FormUpdater, type StepErrors } from "@/components/institution/wizardSteps"
import {
  formatAmount,
  type CostType,
  type InstitutionActivityForm,
} from "@/lib/institutionActivities"

const costOptions: { value: CostType; title: string; text: string }[] = [
  { value: "free", title: "Gratis", text: "No se paga nada." },
  { value: "paid", title: "Pago", text: "Tiene un precio fijo." },
  { value: "consult", title: "Consultar", text: "El precio se pregunta." },
]

const suggestedAmounts = ["500", "1000", "1500", "6000"]

export default function StepCost({
  form,
  update,
  errors,
}: {
  form: InstitutionActivityForm
  update: FormUpdater
  errors: StepErrors
}) {
  return (
    <>
      <Field id="cost" title="¿Tiene costo?" error={errors.cost}>
        <div className="inst-option-cards three">
          {costOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              className={form.costType === option.value ? "inst-option-card selected" : "inst-option-card"}
              aria-pressed={form.costType === option.value}
              onClick={() => update({ costType: option.value })}
            >
              <span className="inst-option-radio" aria-hidden="true" />
              <strong>{option.title}</strong>
              <span>{option.text}</span>
            </button>
          ))}
        </div>
      </Field>

      {form.costType === "paid" && (
        <Field id="amount" title="¿Cuánto cuesta?" error={errors.amount}>
          <label className="inst-label" htmlFor="inst-amount">
            Monto en pesos uruguayos
          </label>
          <div className="inst-amount">
            <span aria-hidden="true">$</span>
            <input
              id="inst-amount"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              value={formatAmount(form.amount)}
              placeholder="0"
              aria-invalid={Boolean(errors.amount)}
              onChange={(event) =>
                update({ amount: event.target.value.replace(/\D/g, "").slice(0, 6) })
              }
            />
          </div>
          <div className="inst-chips">
            {suggestedAmounts.map((amount) => (
              <Chip
                key={amount}
                selected={form.amount === amount}
                onClick={() => update({ amount })}
              >
                ${formatAmount(amount)}
              </Chip>
            ))}
          </div>
          <p className="inst-subtitle">¿Cómo se paga?</p>
          <div className="inst-chips">
            <Chip
              large
              selected={form.paymentPeriod === "unique"}
              onClick={() => update({ paymentPeriod: "unique" })}
            >
              Pago único
            </Chip>
            <Chip
              large
              selected={form.paymentPeriod === "monthly"}
              onClick={() => update({ paymentPeriod: "monthly" })}
            >
              Cuota mensual
            </Chip>
          </div>
        </Field>
      )}

      <Field id="spots" title="Cupos" hint="¿Cuántas personas pueden anotarse?" error={errors.spots}>
        <div className="inst-spots">
          <StepperControl
            value={form.spotsMode === "limited" ? `${form.spots} personas` : "—"}
            onMinus={() =>
              update({
                spotsMode: "limited",
                spots: form.spotsMode === "limited" ? Math.max(1, form.spots - 1) : form.spots,
              })
            }
            onPlus={() =>
              update({
                spotsMode: "limited",
                spots: form.spotsMode === "limited" ? Math.min(500, form.spots + 1) : form.spots,
              })
            }
            minusLabel="Un cupo menos"
            plusLabel="Un cupo más"
            minusDisabled={form.spotsMode === "limited" && form.spots <= 1}
          />
          <div className="inst-chips">
            {[10, 15, 20, 30].map((spots) => (
              <Chip
                key={spots}
                selected={form.spotsMode === "limited" && form.spots === spots}
                onClick={() => update({ spotsMode: "limited", spots })}
              >
                {spots}
              </Chip>
            ))}
            <Chip
              selected={form.spotsMode === "unlimited"}
              onClick={() => update({ spotsMode: "unlimited" })}
            >
              Sin límite
            </Chip>
          </div>
        </div>
      </Field>
    </>
  )
}
