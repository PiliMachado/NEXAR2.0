import { useEffect, useRef, useState } from "react"
import Chip from "@/components/institution/Chip"
import { geocodeAddress, reverseGeocode, sameName, type GeocodeResult } from "@/lib/geocode"
import AddressMap from "@/components/institution/AddressMap"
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
  // --- Dirección → mapa y barrio automático -------------------------------
  const [lookup, setLookup] = useState<{
    status: "idle" | "searching" | "found" | "notfound" | "error"
    result?: GeocodeResult
  }>({ status: "idle" })
  const lastQuery = useRef("")
  const address = form.useCustomVenue ? form.customVenue.trim() : ""

  function applyLocation(result: GeocodeResult) {
    if (result.inMontevideo) {
      const known = montevideoNeighborhoods.find((name) =>
        result.neighborhood ? sameName(name, result.neighborhood) : false,
      )
      update({
        lat: result.lat,
        lon: result.lon,
        outside: false,
        outsideCity: null,
        neighborhood: known ?? result.neighborhood ?? form.neighborhood,
      })
      return
    }
    const city = result.city ?? ""
    const outsideCity = outsideCities.find(
      (option) => option !== "Otra" && city && sameName(option, city),
    )
    update({
      lat: result.lat,
      lon: result.lon,
      outside: true,
      neighborhood: null,
      outsideCity: outsideCity ?? "Otra",
      otherCity: outsideCity ? form.otherCity : city,
    })
  }

  async function searchAddress(text: string, signal?: AbortSignal) {
    if (text.length < 6 || text === lastQuery.current) return
    lastQuery.current = text
    setLookup({ status: "searching" })
    try {
      const result = await geocodeAddress(text, signal)
      if (signal?.aborted) return
      if (!result) {
        setLookup({ status: "notfound" })
        return
      }
      setLookup({ status: "found", result })
      applyLocation(result)
    } catch {
      if (signal?.aborted) return
      lastQuery.current = ""
      setLookup({ status: "error" })
    }
  }

  // Cuando mueven el pin o tocan el mapa: guardamos el punto y buscamos el barrio.
  async function pickPoint(lat: number, lon: number) {
    update({ lat, lon })
    try {
      const result = await reverseGeocode(lat, lon)
      if (!result) return
      const placed = { ...result, lat, lon }
      setLookup({ status: "found", result: placed })
      applyLocation(placed)
    } catch {
      // Sin conexión al buscador: queda el punto y el barrio se elige a mano.
    }
  }

  // Busca sola un segundo después de que dejan de escribir.
  useEffect(() => {
    if (form.modality !== "presencial" || address.length < 6) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => searchAddress(address, controller.signal), 1000)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, form.modality])

  // Barrio detectado que no está en la lista: se muestra como un botón más.
  const neighborhoodOptions =
    form.neighborhood && !montevideoNeighborhoods.includes(form.neighborhood)
      ? [...montevideoNeighborhoods, form.neighborhood]
      : montevideoNeighborhoods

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
                <p className="inst-help" aria-live="polite">
                  {lookup.status === "idle" &&
                    "Escribí la dirección con número de puerta y la buscamos en el mapa."}
                  {lookup.status === "searching" && "Buscando la dirección en el mapa…"}
                  {lookup.status === "found" &&
                    "¿Es acá? Si no, arrastrá el pin 📍 o tocá el lugar correcto en el mapa."}
                  {lookup.status === "notfound" &&
                    "No encontramos la dirección exacta. Tocá en el mapa dónde queda la sede."}
                  {lookup.status === "error" &&
                    "No pudimos buscar la dirección. Tocá en el mapa dónde queda la sede."}
                </p>
                {address.length >= 6 && lookup.status !== "idle" && (
                  <AddressMap
                    label={`Mapa para confirmar la dirección ${address}`}
                    point={
                      form.lat != null && form.lon != null
                        ? [form.lat, form.lon]
                        : lookup.status === "found" && lookup.result
                          ? [lookup.result.lat, lookup.result.lon]
                          : null
                    }
                    onPick={(lat, lon) => void pickPoint(lat, lon)}
                  />
                )}
              </>
            )}
          </Field>

          <Field
            id="area"
            title="Barrio"
            hint={
              lookup.status === "found"
                ? "Lo marcamos solo según la dirección. Si no es correcto, tocá otro."
                : undefined
            }
            error={errors.area}
          >
            {lookup.status === "found" && lookup.result && (
              <p className="inst-help success" aria-live="polite">
                ✓ Detectamos:{" "}
                <strong>
                  {lookup.result.inMontevideo
                    ? (form.neighborhood ?? "Montevideo")
                    : (lookup.result.city ?? "Fuera de Montevideo")}
                </strong>
              </p>
            )}
            <div className="inst-chips">
              {neighborhoodOptions.map((neighborhood) => (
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
