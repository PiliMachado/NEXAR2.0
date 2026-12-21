import { useMemo, useRef, useState } from "react"
import { catalogActivities } from "@/catalog"
import DescriptionAssistant from "@/components/institution/DescriptionAssistant"
import Field from "@/components/institution/Field"
import PhotoFinder from "@/components/institution/PhotoFinder"
import { descriptionStarters, galleryPhotos } from "@/components/institution/photoGallery"
import { type FormUpdater, type StepErrors } from "@/components/institution/wizardSteps"
import { DESCRIPTION_MAX, type InstitutionActivityForm } from "@/lib/institutionActivities"

const MAX_FILE_MB = 8
const HEAVY_FILE_MB = 1.5
const MAX_SIDE = 1200

/** Lee la foto y la achica para que entre en el guardado del navegador. */
function readAndResize(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error("read"))
    reader.onload = () => {
      const dataUrl = String(reader.result)
      const image = new Image()
      image.onerror = () => reject(new Error("image"))
      image.onload = () => {
        const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
        const canvas = document.createElement("canvas")
        canvas.width = Math.round(image.width * scale)
        canvas.height = Math.round(image.height * scale)
        const context = canvas.getContext("2d")
        if (!context) {
          resolve(dataUrl)
          return
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL("image/jpeg", 0.82))
      }
      image.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}

export default function StepPhoto({
  form,
  update,
  errors,
}: {
  form: InstitutionActivityForm
  update: FormUpdater
  errors: StepErrors
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [uploadMessage, setUploadMessage] = useState<{ tone: "info" | "error"; text: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [finder, setFinder] = useState<"search" | "create" | null>(null)

  const principal = form.categories[0]
  const photos = useMemo(() => {
    const suggested = new Set(
      catalogActivities
        .filter((activity) => form.categories.includes(activity.category))
        .map((activity) => activity.image),
    )
    const first = galleryPhotos.filter((photo) => suggested.has(photo.src))
    const rest = galleryPhotos.filter((photo) => !suggested.has(photo.src))
    return { suggested: first, rest }
  }, [form.categories])

  const visibleRest = showAll || photos.suggested.length === 0 ? photos.rest : photos.rest.slice(0, 6)
  const uploaded = form.image?.startsWith("data:") ? form.image : null

  async function handleFile(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setUploadMessage({ tone: "error", text: "Ese archivo no es una foto. Probá con un JPG o PNG." })
      return
    }
    const sizeMb = file.size / (1024 * 1024)
    if (sizeMb > MAX_FILE_MB) {
      setUploadMessage({
        tone: "error",
        text: `La foto pesa ${sizeMb.toFixed(1)} MB y es demasiado grande. Elegí una de menos de ${MAX_FILE_MB} MB.`,
      })
      return
    }
    setLoading(true)
    try {
      const image = await readAndResize(file)
      update({ image, imageCredit: undefined })
      setUploadMessage(
        sizeMb > HEAVY_FILE_MB
          ? {
              tone: "info",
              text: `La foto pesaba ${sizeMb.toFixed(1)} MB: la achicamos para que cargue rápido.`,
            }
          : { tone: "info", text: "¡Listo! Tu foto ya está en la tarjeta." },
      )
    } catch {
      setUploadMessage({ tone: "error", text: "No pudimos abrir esa foto. Probá con otra." })
    } finally {
      setLoading(false)
    }
  }

  function renderPhoto(photo: { src: string; alt: string }) {
    const selected = form.image === photo.src
    return (
      <button
        key={photo.src}
        type="button"
        className={selected ? "inst-photo selected" : "inst-photo"}
        aria-pressed={selected}
        aria-label={photo.alt}
        onClick={() => update({ image: photo.src, imageCredit: undefined })}
      >
        <img src={photo.src} alt="" loading="lazy" />
        {selected && (
          <span className="inst-photo-check" aria-hidden="true">
            ✓ Elegida
          </span>
        )}
      </button>
    )
  }

  const descriptionLength = form.description.length

  return (
    <>
      <Field id="image" title="Foto de la actividad" error={errors.image}>
        <div className="inst-upload">
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="inst-visually-hidden"
            id="inst-upload"
            onChange={(event) => {
              void handleFile(event.target.files?.[0])
              event.target.value = ""
            }}
          />
          <div className="inst-photo-sources">
            <button
              type="button"
              className="inst-secondary-button"
              onClick={() => fileInput.current?.click()}
              disabled={loading}
            >
              <span aria-hidden="true">↑</span>
              {loading ? "Cargando foto…" : "Subir una foto propia"}
            </button>
            <button
              type="button"
              className={finder === "search" ? "inst-secondary-button active" : "inst-secondary-button"}
              aria-pressed={finder === "search"}
              onClick={() => setFinder(finder === "search" ? null : "search")}
            >
              <span aria-hidden="true">⌕</span> Buscar una foto
            </button>
            <button
              type="button"
              className={finder === "create" ? "inst-secondary-button active" : "inst-secondary-button"}
              aria-pressed={finder === "create"}
              onClick={() => setFinder(finder === "create" ? null : "create")}
            >
              <span aria-hidden="true">✨</span> Crear foto con IA
            </button>
          </div>
          {finder && <PhotoFinder mode={finder} form={form} update={update} />}
          {form.image && form.imageCredit && (
            <div className="inst-uploaded">
              <img src={form.image} alt="Foto elegida" referrerPolicy="no-referrer" />
              <span>✓ {form.imageCredit}</span>
            </div>
          )}
          {uploaded && (
            <div className="inst-uploaded">
              <img src={uploaded} alt="Tu foto subida" />
              <span>✓ Usando tu foto</span>
            </div>
          )}
          {uploadMessage && (
            <p
              className={uploadMessage.tone === "error" ? "inst-error" : "inst-help success"}
              role={uploadMessage.tone === "error" ? "alert" : "status"}
            >
              {uploadMessage.text}
            </p>
          )}
        </div>

        {photos.suggested.length > 0 && (
          <>
            <p className="inst-subtitle">Sugeridas para {principal}</p>
            <div className="inst-photo-grid">{photos.suggested.map(renderPhoto)}</div>
          </>
        )}
        <p className="inst-subtitle">
          {photos.suggested.length > 0 ? "Otras fotos" : "Elegí una foto de la galería"}
        </p>
        <div className="inst-photo-grid">{visibleRest.map(renderPhoto)}</div>
        {!showAll && photos.suggested.length > 0 && photos.rest.length > 6 && (
          <button type="button" className="inst-secondary-button" onClick={() => setShowAll(true)}>
            Ver todas las fotos ({photos.rest.length})
          </button>
        )}
      </Field>

      <Field
        id="description"
        title="Descripción corta"
        hint="Contá en pocas líneas de qué se trata. Si querés, te ayudamos a redactarla."
        optional
      >
        <DescriptionAssistant form={form} update={update} />

        <label className="inst-label" htmlFor="inst-description">
          Descripción (podés editarla como quieras)
        </label>
        <textarea
          id="inst-description"
          className="inst-input inst-textarea"
          value={form.description}
          maxLength={DESCRIPTION_MAX}
          rows={6}
          placeholder="Por ejemplo: Clases de yoga suave para ganar flexibilidad y equilibrio."
          aria-describedby="inst-description-count"
          onChange={(event) => update({ description: event.target.value })}
        />
        <div className="inst-selection-row">
          <p
            className={descriptionLength >= DESCRIPTION_MAX - 20 ? "inst-counter near" : "inst-counter"}
            id="inst-description-count"
            aria-live="polite"
          >
            {descriptionLength} de {DESCRIPTION_MAX} letras
          </p>
          {descriptionLength > 0 && (
            <button
              type="button"
              className="inst-link-button"
              onClick={() => update({ description: "" })}
            >
              Borrar descripción
            </button>
          )}
        </div>
        <p className="inst-subtitle">O sumá una frase tocándola</p>
        <div className="inst-chips">
          {descriptionStarters.map((phrase) => (
            <button
              key={phrase}
              type="button"
              className="inst-chip phrase"
              disabled={form.description.includes(phrase)}
              onClick={() => {
                const joined = form.description.trim()
                  ? `${form.description.trim()} ${phrase}`
                  : phrase
                update({ description: joined.slice(0, DESCRIPTION_MAX) })
              }}
            >
              <span aria-hidden="true">+</span> {phrase}
            </button>
          ))}
        </div>
      </Field>
    </>
  )
}
