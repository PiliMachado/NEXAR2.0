import { useState } from "react"
import { type FormUpdater } from "@/components/institution/wizardSteps"
import { type InstitutionActivityForm } from "@/lib/institutionActivities"
import {
  defaultImagePrompt,
  generatedImageUrl,
  searchPhotos,
  suggestedSearches,
  type FoundPhoto,
  type ImageStyle,
} from "@/lib/photoSources"

type Mode = "search" | "create"

/** "Buscar una foto" (fotos libres) y "Crear con IA", dentro del paso de la foto. */
export default function PhotoFinder({
  mode,
  form,
  update,
}: {
  mode: Mode
  form: InstitutionActivityForm
  update: FormUpdater
}) {
  return mode === "search" ? (
    <PhotoSearch form={form} update={update} />
  ) : (
    <PhotoCreate form={form} update={update} />
  )
}

function PhotoSearch({ form, update }: { form: InstitutionActivityForm; update: FormUpdater }) {
  const [text, setText] = useState("")
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle")
  const [results, setResults] = useState<FoundPhoto[]>([])
  const suggestions = suggestedSearches(form.categories[0], form.name)

  async function run(query: string) {
    if (!query.trim()) return
    setStatus("loading")
    try {
      setResults(await searchPhotos(query))
      setStatus("done")
    } catch {
      setStatus("error")
    }
  }

  return (
    <div className="inst-photo-finder">
      <form
        className="inst-photo-search"
        onSubmit={(event) => {
          event.preventDefault()
          void run(text)
        }}
      >
        <label className="inst-label" htmlFor="inst-photo-query">
          ¿Qué foto buscás?
        </label>
        <div className="inst-photo-search-row">
          <input
            id="inst-photo-query"
            className="inst-input"
            value={text}
            placeholder="Por ejemplo: yoga, guitarra, huerta"
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit" className="inst-primary-button" disabled={status === "loading"}>
            Buscar
          </button>
        </div>
      </form>
      <p className="inst-subtitle">O tocá una búsqueda</p>
      <div className="inst-chips">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion.label}
            type="button"
            className="inst-chip"
            onClick={() => {
              setText(suggestion.label)
              void run(suggestion.query)
            }}
          >
            {suggestion.label}
          </button>
        ))}
      </div>

      <p className="inst-help" aria-live="polite">
        {status === "loading" && "Buscando fotos…"}
        {status === "error" && "No pudimos buscar ahora. Probá de nuevo o elegí una de la galería."}
        {status === "done" && results.length === 0 && "No encontramos fotos. Probá con otra palabra (en inglés suele encontrar más)."}
        {status === "done" && results.length > 0 && "Fotos libres para usar. Se guarda el crédito del autor."}
      </p>

      {results.length > 0 && (
        <div className="inst-photo-grid">
          {results.map((photo) => {
            const selected = form.image === photo.url
            return (
              <button
                key={photo.id}
                type="button"
                className={selected ? "inst-photo selected" : "inst-photo"}
                aria-pressed={selected}
                aria-label={photo.title}
                onClick={() => update({ image: photo.url, imageCredit: photo.credit })}
              >
                <img src={photo.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
                {selected && (
                  <span className="inst-photo-check" aria-hidden="true">
                    ✓ Elegida
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

const styles: { value: ImageStyle; label: string }[] = [
  { value: "foto", label: "Foto realista" },
  { value: "ilustracion", label: "Ilustración" },
  { value: "acuarela", label: "Acuarela" },
]

function PhotoCreate({ form, update }: { form: InstitutionActivityForm; update: FormUpdater }) {
  const [prompt, setPrompt] = useState(() => defaultImagePrompt(form.name, form.categories[0]))
  const [style, setStyle] = useState<ImageStyle>("foto")
  const [options, setOptions] = useState<string[]>([])
  const [loaded, setLoaded] = useState<Record<string, "ok" | "error">>({})

  function create() {
    const base = Math.floor(Math.random() * 1_000_000)
    setLoaded({})
    setOptions([0, 1].map((index) => generatedImageUrl(prompt, style, base + index)))
  }

  const waiting = options.some((url) => !loaded[url])

  return (
    <div className="inst-photo-finder">
      <label className="inst-label" htmlFor="inst-photo-prompt">
        Contá cómo te imaginás la imagen
      </label>
      <textarea
        id="inst-photo-prompt"
        className="inst-input inst-textarea"
        rows={3}
        maxLength={240}
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
      />
      <p className="inst-subtitle">Estilo</p>
      <div className="inst-chips">
        {styles.map((option) => (
          <button
            key={option.value}
            type="button"
            className={style === option.value ? "inst-chip selected" : "inst-chip"}
            aria-pressed={style === option.value}
            onClick={() => setStyle(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="inst-primary-button"
        onClick={create}
        disabled={!prompt.trim() || (options.length > 0 && waiting)}
      >
        ✨ {options.length ? "Crear otras" : "Crear imagen con IA"}
      </button>
      <p className="inst-help" aria-live="polite">
        {options.length > 0 && waiting
          ? "Creando las imágenes… puede tardar unos segundos."
          : "En el prototipo usamos un servicio gratuito de IA; en la versión final se usa uno propio."}
      </p>

      {options.length > 0 && (
        <div className="inst-photo-grid">
          {options.map((url, index) => {
            const selected = form.image === url
            const state = loaded[url]
            return (
              <button
                key={url}
                type="button"
                className={selected ? "inst-photo selected" : "inst-photo"}
                aria-pressed={selected}
                aria-label={`Opción ${index + 1} creada con IA`}
                disabled={state !== "ok"}
                onClick={() => update({ image: url, imageCredit: "Imagen creada con IA" })}
              >
                {state !== "ok" && (
                  <span className="inst-photo-loading">
                    {state === "error" ? "No se pudo crear. Probá de nuevo." : "Creando…"}
                  </span>
                )}
                <img
                  src={url}
                  alt=""
                  referrerPolicy="no-referrer"
                  style={state === "ok" ? undefined : { opacity: 0 }}
                  onLoad={() => setLoaded((current) => ({ ...current, [url]: "ok" }))}
                  onError={() => setLoaded((current) => ({ ...current, [url]: "error" }))}
                />
                {selected && (
                  <span className="inst-photo-check" aria-hidden="true">
                    ✓ Elegida
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
