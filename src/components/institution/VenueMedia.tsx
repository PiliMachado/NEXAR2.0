import { useRef, useState } from "react"
import Field from "@/components/institution/Field"
import VenueVideo from "@/components/institution/VenueVideo"
import { type FormUpdater, type StepErrors } from "@/components/institution/wizardSteps"
import { type InstitutionActivityForm } from "@/lib/institutionActivities"
import { createMediaId, putMedia } from "@/lib/verification"

export const MAX_VENUE_PHOTOS = 4
const MAX_PHOTO_MB = 12
const MAX_VIDEO_MB = 80
const MAX_VIDEO_SECONDS = 30
/** Margen: un video de "30 s" del celular suele durar 30,4 s. */
const VIDEO_TOLERANCE = 5
const MAX_SIDE = 1200

/** Achica la foto a 1200 px JPEG (igual que la foto de la actividad). */
function resizePhoto(file: File): Promise<string> {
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
        resolve(canvas.toDataURL("image/jpeg", 0.78))
      }
      image.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}

/** Duración del video en segundos (NaN si el navegador no la sabe leer). */
function videoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement("video")
    video.preload = "metadata"
    const done = (value: number) => {
      URL.revokeObjectURL(url)
      resolve(value)
    }
    video.onloadedmetadata = () => done(video.duration)
    video.onerror = () => done(Number.NaN)
    window.setTimeout(() => done(Number.NaN), 8000)
    video.src = url
  })
}

type Message = { tone: "info" | "error"; text: string } | null

/**
 * Fotos (obligatorias, hasta 4) y video corto (opcional) del lugar.
 * Solo los ve Astur para verificar que el lugar existe y es accesible.
 */
export default function VenueMedia({
  form,
  update,
  errors,
}: {
  form: InstitutionActivityForm
  update: FormUpdater
  errors: StepErrors
}) {
  const photoInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const cameraInput = useRef<HTMLInputElement>(null)
  const recorderInput = useRef<HTMLInputElement>(null)
  const [photoMessage, setPhotoMessage] = useState<Message>(null)
  const [videoMessage, setVideoMessage] = useState<Message>(null)
  const [loadingPhotos, setLoadingPhotos] = useState(false)
  const [loadingVideo, setLoadingVideo] = useState(false)
  const photos = form.venuePhotos ?? []
  const left = MAX_VENUE_PHOTOS - photos.length

  async function addPhotos(list: FileList | null) {
    if (!list || list.length === 0) return
    const files = [...list]
    const notImages = files.filter((file) => !file.type.startsWith("image/"))
    const tooBig = files.filter((file) => file.size > MAX_PHOTO_MB * 1024 * 1024)
    const valid = files
      .filter((file) => file.type.startsWith("image/") && file.size <= MAX_PHOTO_MB * 1024 * 1024)
      .slice(0, left)
    setLoadingPhotos(true)
    try {
      const added: string[] = []
      for (const file of valid) added.push(await resizePhoto(file))
      update({ venuePhotos: [...photos, ...added] })
      const notes: string[] = []
      if (added.length) notes.push(added.length === 1 ? "Sumamos 1 foto." : `Sumamos ${added.length} fotos.`)
      if (files.length - notImages.length - tooBig.length > valid.length) {
        notes.push(`Se pueden subir hasta ${MAX_VENUE_PHOTOS} fotos.`)
      }
      if (notImages.length) notes.push("Algún archivo no era una foto.")
      if (tooBig.length) notes.push(`Alguna foto pesaba más de ${MAX_PHOTO_MB} MB.`)
      setPhotoMessage({
        tone: added.length ? "info" : "error",
        text: notes.join(" ") || "No pudimos sumar esas fotos.",
      })
    } catch {
      setPhotoMessage({ tone: "error", text: "No pudimos abrir alguna de las fotos. Probá con otra." })
    } finally {
      setLoadingPhotos(false)
    }
  }

  async function addVideo(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith("video/")) {
      setVideoMessage({ tone: "error", text: "Ese archivo no es un video. Probá con un MP4 o MOV." })
      return
    }
    const sizeMb = file.size / (1024 * 1024)
    if (sizeMb > MAX_VIDEO_MB) {
      setVideoMessage({
        tone: "error",
        text: `El video pesa ${sizeMb.toFixed(0)} MB. Elegí uno más corto, de hasta ${MAX_VIDEO_SECONDS} segundos.`,
      })
      return
    }
    setLoadingVideo(true)
    try {
      const seconds = await videoDuration(file)
      if (Number.isFinite(seconds) && seconds > MAX_VIDEO_SECONDS + VIDEO_TOLERANCE) {
        setVideoMessage({
          tone: "error",
          text: `El video dura ${Math.round(seconds)} segundos. Elegí uno de hasta ${MAX_VIDEO_SECONDS} segundos.`,
        })
        return
      }
      const id = createMediaId()
      await putMedia(id, file)
      update({ venueVideoId: id, venueVideoName: file.name })
      setVideoMessage({ tone: "info", text: "¡Listo! Ya está el video del lugar." })
    } catch {
      setVideoMessage({
        tone: "error",
        text: "No pudimos guardar el video en este navegador. Probá con uno más corto.",
      })
    } finally {
      setLoadingVideo(false)
    }
  }

  return (
    <Field
      id="venuePhotos"
      title="Fotos y video del lugar"
      hint="Esto lo ve solo Astur para verificar el lugar. Mostrá la entrada y el salón donde se hace la actividad."
      error={errors.venuePhotos}
    >
      <div className="inst-venue-media">
        <div className="inst-venue-block">
          <p className="inst-subtitle">
            Fotos del lugar <span className="inst-muted">(al menos 1, hasta {MAX_VENUE_PHOTOS})</span>
          </p>
          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            multiple
            className="inst-visually-hidden"
            aria-label="Subir fotos del lugar"
            tabIndex={-1}
            onChange={(event) => {
              void addPhotos(event.target.files)
              event.target.value = ""
            }}
          />
          <input
            ref={cameraInput}
            type="file"
            accept="image/*"
            capture="environment"
            className="inst-visually-hidden"
            aria-label="Sacar una foto del lugar"
            tabIndex={-1}
            onChange={(event) => {
              void addPhotos(event.target.files)
              event.target.value = ""
            }}
          />
          {photos.length > 0 && (
            <ul className="inst-venue-photos">
              {photos.map((photo, index) => (
                <li key={`${index}-${photo.length}`}>
                  <img src={photo} alt={`Foto ${index + 1} del lugar`} />
                  <button
                    type="button"
                    className="inst-secondary-button danger"
                    onClick={() => update({ venuePhotos: photos.filter((_, i) => i !== index) })}
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          )}
          {left > 0 && (
            <div className="inst-venue-buttons">
              <button
                type="button"
                className="inst-secondary-button"
                disabled={loadingPhotos}
                onClick={() => photoInput.current?.click()}
              >
                <span aria-hidden="true">↑</span>
                {loadingPhotos
                  ? "Cargando fotos…"
                  : photos.length === 0
                    ? "Subir fotos del lugar"
                    : `Sumar otra foto (quedan ${left})`}
              </button>
              <button
                type="button"
                className="inst-secondary-button inst-mobile-only"
                disabled={loadingPhotos}
                onClick={() => cameraInput.current?.click()}
              >
                <span aria-hidden="true">📷</span> Sacar una foto ahora
              </button>
            </div>
          )}
          {photoMessage && (
            <p
              className={photoMessage.tone === "error" ? "inst-error" : "inst-help success"}
              role={photoMessage.tone === "error" ? "alert" : "status"}
            >
              {photoMessage.text}
            </p>
          )}
        </div>

        <div className="inst-venue-block">
          <p className="inst-subtitle">
            Video corto del lugar{" "}
            <span className="inst-muted">(opcional, recomendado · hasta {MAX_VIDEO_SECONDS} segundos)</span>
          </p>
          <input
            ref={videoInput}
            type="file"
            accept="video/*"
            className="inst-visually-hidden"
            aria-label="Subir video del lugar"
            tabIndex={-1}
            onChange={(event) => {
              void addVideo(event.target.files?.[0])
              event.target.value = ""
            }}
          />
          <input
            ref={recorderInput}
            type="file"
            accept="video/*"
            capture="environment"
            className="inst-visually-hidden"
            aria-label="Grabar un video del lugar"
            tabIndex={-1}
            onChange={(event) => {
              void addVideo(event.target.files?.[0])
              event.target.value = ""
            }}
          />
          {form.venueVideoId ? (
            <div className="inst-venue-video-box">
              <VenueVideo id={form.venueVideoId} label="Video del lugar" />
              <div className="inst-venue-video-actions">
                <button
                  type="button"
                  className="inst-secondary-button"
                  disabled={loadingVideo}
                  onClick={() => videoInput.current?.click()}
                >
                  Cambiar video
                </button>
                <button
                  type="button"
                  className="inst-secondary-button danger"
                  onClick={() => update({ venueVideoId: null, venueVideoName: undefined })}
                >
                  Quitar video
                </button>
              </div>
            </div>
          ) : (
            <div className="inst-venue-buttons">
              <button
                type="button"
                className="inst-secondary-button"
                disabled={loadingVideo}
                onClick={() => videoInput.current?.click()}
              >
                <span aria-hidden="true">↑</span>
                {loadingVideo ? "Cargando video…" : "Subir un video"}
              </button>
              <button
                type="button"
                className="inst-secondary-button inst-mobile-only"
                disabled={loadingVideo}
                onClick={() => recorderInput.current?.click()}
              >
                <span aria-hidden="true">🎥</span> Grabar un video ahora
              </button>
            </div>
          )}
          {videoMessage && (
            <p
              className={videoMessage.tone === "error" ? "inst-error" : "inst-help success"}
              role={videoMessage.tone === "error" ? "alert" : "status"}
            >
              {videoMessage.text}
            </p>
          )}
        </div>
      </div>
    </Field>
  )
}
