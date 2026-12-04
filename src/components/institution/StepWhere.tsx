import Chip from "@/components/institution/Chip"
import Field from "@/components/institution/Field"
import { type FormUpdater, type StepErrors } from "@/components/institution/wizardSteps"
import { montevideoNeighborhoods } from "@/lib/activities"
import {
  knownVenueLocation,
  type InstitutionActivityForm,
  type OutsideCity,
  type Platform,
} from "@/lib/institutionActivities"

const outsideCities: OutsideCity[] = ["Punta del Este", "Salto", "Otra"]
const platforms: { value: Platform; label: string }[] = [
  { value: "Zoom", label: "Zoom" },
  { value: "Meet", label: "Google Meet" },
  { value: "WhatsApp", label: "WhatsApp" },
  { value: "Otra", label: "Otra" },
]

export default function StepWhere({
  form,
  update,
  errors,
  venues,
}: {
  form: InstitutionActivityForm
  update: FormUpdater
  errors: StepErrors
  venues: string[]
}) {
  function chooseVenue(venue: string) {
    const location = knownVenueLocation(venue)
    const patch: Partial<InstitutionActivityForm> = { venue, useCustomVenue: false }
    if (location?.outside) {
      patch.outside = true
      patch.outsideCity = location.city ?? null
      patch.neighborhood = null
    } else if (location?.neighborhood) {
      patch.outside = false
      patch.outsideCity = null
      patch.neighborhood = location.neighborhood
    }
    update(patch)
  }

  return (
    <>
      <Field id="modality" title="¿Es presencial o virtual?" error={errors.modality}>
        <div className="inst-option-cards two">
          <button
            type="button"
            className={form.modality === "presencial" ? "inst-option-card selected" : "inst-option-card"}
            aria-pressed={form.modality === "presencial"}
            onClick={() => update({ modality: "presencial" })}
          >
            <span className="inst-option-radio" aria-hidden="true" />
            <strong>Presencial</strong>
            <span>Se encuentran en una sede.</span>
          </button>
          <button
            type="button"
            className={form.modality === "virtual" ? "inst-option-card selected" : "inst-option-card"}
            aria-pressed={form.modality === "virtual"}
            onClick={() => update({ modality: "virtual" })}
          >
            <span className="inst-option-radio" aria-hidden="true" />
            <strong>Virtual</strong>
            <span>Se conectan desde su casa.</span>
          </button>
        </div>
      </Field>

      {form.modality === "presencial" && (
        <>
          <Field
            id="venue"
            title="Sede"
            hint={venues.length > 0 ? "Estas son las sedes que ya usaron." : undefined}
            error={errors.venue}
          >
            <div className="inst-chips">
              {venues.map((venue) => (
                <Chip
                  key={venue}
                  large
                  selected={!form.useCustomVenue && form.venue === venue}
                  onClick={() => chooseVenue(venue)}
                >
                  {venue}
                </Chip>
              ))}
              <Chip
                large
                selected={form.useCustomVenue}
                onClick={() => update({ useCustomVenue: true, venue: null })}
              >
                Otra sede
              </Chip>
            </div>
            {(form.useCustomVenue || venues.length === 0) && (
              <>
                <label className="inst-label" htmlFor="inst-custom-venue">
                  Nombre o dirección de la sede
                </label>
                <input
                  id="inst-custom-venue"
                  className="inst-input"
                  value={form.customVenue}
                  maxLength={60}
                  placeholder="Por ejemplo: Club Social Malvín, Av. Italia 4500"
                  aria-invalid={Boolean(errors.venue)}
                  onChange={(event) =>
                    update({ customVenue: event.target.value, useCustomVenue: true, venue: null })
                  }
                />
              </>
            )}
          </Field>

          <Field id="area" title="Barrio" error={errors.area}>
            <div className="inst-chips">
              {montevideoNeighborhoods.map((neighborhood) => (
                <Chip
                  key={neighborhood}
                  selected={!form.outside && form.neighborhood === neighborhood}
                  onClick={() =>
                    update({ neighborhood, outside: false, outsideCity: null })
                  }
                >
                  {neighborhood}
                </Chip>
              ))}
              <Chip
                selected={form.outside}
                onClick={() => update({ outside: true, neighborhood: null })}
              >
                Fuera de Montevideo
              </Chip>
            </div>
            {form.outside && (
              <div className="inst-subgroup">
                <p className="inst-subtitle">¿En qué ciudad?</p>
                <div className="inst-chips">
                  {outsideCities.map((city) => (
                    <Chip
                      key={city}
                      large
                      selected={form.outsideCity === city}
                      onClick={() => update({ outsideCity: city })}
                    >
                      {city}
                    </Chip>
                  ))}
                </div>
                {form.outsideCity === "Otra" && (
                  <>
                    <label className="inst-label" htmlFor="inst-other-city">
                      Nombre de la ciudad
                    </label>
                    <input
                      id="inst-other-city"
                      className="inst-input"
                      value={form.otherCity}
                      maxLength={40}
                      placeholder="Por ejemplo: Colonia"
                      onChange={(event) => update({ otherCity: event.target.value })}
                    />
                  </>
                )}
              </div>
            )}
          </Field>
        </>
      )}

      {form.modality === "virtual" && (
        <Field id="platform" title="¿Por dónde se conectan?" error={errors.platform}>
          <div className="inst-chips">
            {platforms.map((platform) => (
              <Chip
                key={platform.value}
                large
                selected={form.platform === platform.value}
                onClick={() => update({ platform: platform.value })}
              >
                {platform.label}
              </Chip>
            ))}
          </div>
          <p className="inst-help">
            El enlace para entrar se lo mandan ustedes a cada persona inscripta.
          </p>
        </Field>
      )}
    </>
  )
}
