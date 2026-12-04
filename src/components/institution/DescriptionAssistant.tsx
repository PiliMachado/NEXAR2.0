import { useEffect, useRef, useState } from "react"
import { describeActivityWithDelay } from "@/lib/describeActivity"
import { type InstitutionActivityForm } from "@/lib/institutionActivities"
import { type FormUpdater } from "@/components/institution/wizardSteps"

// Tipos mínimos de la Web Speech API (no vienen en lib.dom de TypeScript).
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } }
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> }
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type RecognitionConstructor = new () => Recognition

function getRecognition(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null
  const speechWindow = window as unknown as {
    SpeechRecognition?: RecognitionConstructor
    webkitSpeechRecognition?: RecognitionConstructor
  }
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null
}

const speechErrors: Record<string, string> = {
  "not-allowed": "No tenemos permiso para usar el micrófono. Podés habilitarlo en el navegador o escribir unas palabras.",
  "service-not-allowed": "No tenemos permiso para usar el micrófono. Podés escribir unas palabras.",
  "no-speech": "No escuchamos nada. Probá de nuevo, más cerca del micrófono.",
  "audio-capture": "No encontramos un micrófono. Podés escribir unas palabras.",
  network: "Se cortó la conexión mientras grababas. Probá de nuevo o escribí unas palabras.",
}

export default function DescriptionAssistant({
  form,
  update,
}: {
  form: InstitutionActivityForm
  update: FormUpdater
}) {
  const Recognition = getRecognition()
  const recognitionRef = useRef<Recognition | null>(null)
  const notesRef = useRef(form.descriptionNotes)
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState("")
  const [speechMessage, setSpeechMessage] = useState("")
  const [generating, setGenerating] = useState(false)
  const [variant, setVariant] = useState(0)
  const [generated, setGenerated] = useState(false)

  notesRef.current = form.descriptionNotes

  useEffect(() => () => recognitionRef.current?.abort(), [])

  function startListening() {
    if (!Recognition) return
    setSpeechMessage("")
    const recognition = new Recognition()
    recognition.lang = "es-UY"
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (event) => {
      let finalText = ""
      let interimText = ""
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index]
        if (result.isFinal) finalText += result[0].transcript
        else interimText += result[0].transcript
      }
      if (finalText.trim()) {
        const current = notesRef.current.trim()
        update({ descriptionNotes: `${current ? `${current} ` : ""}${finalText.trim()}` })
      }
      setInterim(interimText)
    }
    recognition.onerror = (event) => {
      if (event.error !== "aborted") {
        setSpeechMessage(speechErrors[event.error] ?? "No pudimos grabar. Probá de nuevo o escribí unas palabras.")
      }
    }
    recognition.onend = () => {
      setListening(false)
      setInterim("")
    }
    recognitionRef.current = recognition
    try {
      recognition.start()
      setListening(true)
    } catch {
      setSpeechMessage("No pudimos empezar a grabar. Probá de nuevo o escribí unas palabras.")
    }
  }

  function stopListening() {
    recognitionRef.current?.stop()
    setListening(false)
  }

  async function generate(nextVariant: number) {
    if (listening) stopListening()
    setGenerating(true)
    const text = await describeActivityWithDelay(form, form.descriptionNotes, nextVariant)
    update({ description: text })
    setVariant(nextVariant)
    setGenerated(true)
    setGenerating(false)
  }

  return (
    <div className="inst-assistant">
      <div className="inst-assistant-heading">
        <span className="inst-assistant-badge">IA</span>
        <div>
          <h4>Te ayudamos a escribirla</h4>
          <p>
            {Recognition
              ? "Contanos con tu voz o con unas palabras sueltas, y armamos el texto."
              : "Escribí unas palabras sueltas y armamos el texto."}
          </p>
        </div>
      </div>

      {Recognition ? (
        <div className="inst-voice">
          <button
            type="button"
            className={listening ? "inst-mic recording" : "inst-mic"}
            aria-pressed={listening}
            onClick={listening ? stopListening : startListening}
          >
            <span className="inst-mic-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
              </svg>
            </span>
            {listening ? "Detener grabación" : "Grabar un audio"}
          </button>
          <p className="inst-help" aria-live="polite">
            {listening
              ? "Te estamos escuchando… Contá de qué se trata y tocá «Detener» al terminar."
              : "Tocá el micrófono y contá la actividad como se la contarías a alguien."}
          </p>
          {listening && interim && (
            <p className="inst-interim" aria-live="polite">
              {interim}
            </p>
          )}
        </div>
      ) : (
        <div className="inst-note" role="note">
          <p>
            Este navegador no permite grabar audio para dictar. No pasa nada: escribí unas
            palabras acá abajo y nosotros armamos el texto.
          </p>
        </div>
      )}
      {speechMessage && (
        <p className="inst-error" role="alert">
          <span aria-hidden="true">!</span>
          {speechMessage}
        </p>
      )}

      <label className="inst-label" htmlFor="inst-notes">
        {Recognition ? "Lo que contaste (podés corregirlo) o unas palabras sueltas" : "Unas palabras sueltas"}
      </label>
      <textarea
        id="inst-notes"
        className="inst-input inst-textarea small"
        rows={2}
        maxLength={400}
        value={form.descriptionNotes}
        placeholder="Por ejemplo: respiración, relajación, para principiantes"
        onChange={(event) => update({ descriptionNotes: event.target.value })}
      />

      <div className="inst-assistant-actions">
        <button
          type="button"
          className="inst-primary-button"
          onClick={() => void generate(generated ? variant + 1 : variant)}
          disabled={generating}
          aria-busy={generating}
        >
          {generating ? (
            <>
              <span className="inst-spinner" aria-hidden="true" />
              Redactando…
            </>
          ) : generated ? (
            "Volver a generar"
          ) : (
            "Generar descripción con IA"
          )}
        </button>
        <p className="inst-small-note">En la versión final la redacción la hace una IA.</p>
      </div>
      <p className="inst-visually-hidden" aria-live="polite">
        {generating ? "Redactando la descripción" : generated ? "Descripción lista, podés editarla abajo." : ""}
      </p>
    </div>
  )
}
