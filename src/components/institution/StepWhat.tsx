import Chip from "@/components/institution/Chip"
import Field from "@/components/institution/Field"
import { type FormUpdater, type StepErrors } from "@/components/institution/wizardSteps"
import {
  institutionCategories,
  type InstitutionActivityForm,
} from "@/lib/institutionActivities"

const categoryIcons: Record<string, string> = {
  "Actividad física": "351bf.svg",
  "Arte y Manualidades": "c7a1a.svg",
  Ciencia: "ce317.svg",
  Idiomas: "988a2.svg",
  "Intercambios Culturales": "6cb7a.svg",
  "Literarios y Escritura": "30abe.svg",
  "Lúdicas Cognitivas": "3c280.svg",
  Tecnológicas: "1cca9.svg",
  Vivenciales: "99902.svg",
  Otros: "otros.svg",
}

const NAME_MAX = 60

export default function StepWhat({
  form,
  update,
  errors,
}: {
  form: InstitutionActivityForm
  update: FormUpdater
  errors: StepErrors
}) {
  function toggleCategory(category: string) {
    const selected = form.categories.includes(category)
    update({
      categories: selected
        ? form.categories.filter((item) => item !== category)
        : [...form.categories, category],
    })
  }

  return (
    <>
      <Field
        id="name"
        title="Nombre de la actividad"
        hint="Es lo único que tenés que escribir en este paso."
        error={errors.name}
      >
        <label className="inst-visually-hidden" htmlFor="inst-name">
          Nombre de la actividad
        </label>
        <input
          id="inst-name"
          className="inst-input large"
          value={form.name}
          maxLength={NAME_MAX}
          autoComplete="off"
          placeholder="Por ejemplo: Yoga suave"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "name-error" : "inst-name-count"}
          onChange={(event) => update({ name: event.target.value })}
        />
        <p className="inst-counter" id="inst-name-count">
          {form.name.length} de {NAME_MAX} letras
        </p>
      </Field>

      <Field
        id="categories"
        title="Categoría"
        hint="Podés elegir más de una. La primera que toques es la principal."
        error={errors.categories}
      >
        <div className="inst-chips inst-category-chips">
          {institutionCategories.map((category) => {
            const position = form.categories.indexOf(category)
            return (
              <Chip
                key={category}
                selected={position >= 0}
                onClick={() => toggleCategory(category)}
                label={`${category}${position === 0 ? " (principal)" : ""}`}
                large
              >
                <span className="inst-chip-icon" aria-hidden="true">
                  <img src={`/assets/${categoryIcons[category]}`} alt="" />
                </span>
                {category}
                {position === 0 && <span className="inst-chip-badge">Principal</span>}
              </Chip>
            )
          })}
        </div>
        {form.categories.length > 1 && (
          <div className="inst-note">
            <p>
              Principal: <strong>{form.categories[0]}</strong>. También aparece en:{" "}
              {form.categories.slice(1).join(", ")}.
            </p>
            <div className="inst-inline-actions">
              {form.categories.slice(1).map((category) => (
                <button
                  key={category}
                  type="button"
                  className="inst-link-button"
                  onClick={() =>
                    update({
                      categories: [
                        category,
                        ...form.categories.filter((item) => item !== category),
                      ],
                    })
                  }
                >
                  Hacer principal «{category}»
                </button>
              ))}
            </div>
          </div>
        )}
      </Field>
    </>
  )
}
