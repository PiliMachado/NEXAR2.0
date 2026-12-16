import AccountTypeIcon from "@/components/account/AccountTypeIcon"
import { type AccountType } from "@/lib/storage"

const typeCards: { type: AccountType; title: string; description: string }[] = [
  {
    type: "senior",
    title: "Persona mayor",
    description: "Me anoto yo a las actividades.",
  },
  {
    type: "moderator",
    title: "Moderador",
    description: "Acompaño a una persona mayor y la anoto en su nombre.",
  },
  {
    type: "institution",
    title: "Institución",
    description: "Publicamos actividades. Si ya tienen cuenta, ingresan desde acá.",
  },
]

/** Tres botones grandes para elegir el tipo de cuenta (radiogroup). */
export default function AccountTypePicker({
  value,
  onChange,
  institutionDisabled = false,
}: {
  value: AccountType
  onChange: (type: AccountType) => void
  institutionDisabled?: boolean
}) {
  return (
    <div className="account-type-picker">
      <p className="account-type-question" id="account-type-label">
        ¿Qué tipo de cuenta querés crear?
      </p>
      <div
        className="account-type-options"
        role="radiogroup"
        aria-labelledby="account-type-label"
      >
        {typeCards.map((card) => {
          const selected = value === card.type
          const disabled = card.type === "institution" && institutionDisabled
          return (
            <button
              key={card.type}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              data-autofocus={selected ? true : undefined}
              className={[
                "account-type-option",
                selected ? "selected" : "",
                disabled ? "disabled" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onChange(card.type)}
            >
              <span className="account-type-icon">
                <AccountTypeIcon type={card.type} />
              </span>
              <span className="account-type-text">
                <strong>{card.title}</strong>
                <span>
                  {disabled
                    ? "Se crea desde “Crear cuenta”, no al anotarse a una actividad."
                    : card.description}
                </span>
              </span>
              {selected && (
                <span className="account-type-check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
