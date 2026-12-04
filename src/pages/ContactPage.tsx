import { useState } from "react"
import PublicBackButton from "@/components/PublicBackButton"

type ContactField = "name" | "contact" | "message"

const errorBorder = { borderColor: "#9B3D31" }

function contactError(value: string) {
  const text = value.trim()
  if (!text) return "Escribí tu email o tu celular para que podamos responderte."
  if (text.includes("@")) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)
      ? ""
      : "Revisá el email: tiene que ser como nombre@correo.com."
  }
  const digits = text.replace(/[\s-]/g, "")
  if (!/^\+?\d+$/.test(digits)) {
    return "Escribí un email o un número de celular, sin letras."
  }
  return isUruguayanMobile(text)
    ? ""
    : "Revisá el celular: tiene que tener 9 números y empezar con 09."
}

// Misma regla que el registro: celular uruguayo de 9 dígitos que empieza con 09.
// Acepta espacios y guiones, y el prefijo +598 opcional (con o sin el 0 inicial).
function isUruguayanMobile(value: string) {
  const digits = value.replace(/[\s-]/g, "")
  const local = /^\+?598/.test(digits)
    ? digits.replace(/^\+?598/, "").replace(/^(?!0)/, "0")
    : digits
  return /^09\d{7}$/.test(local)
}

function validate(values: Record<ContactField, string>) {
  return {
    name: values.name.trim() ? "" : "Escribí tu nombre.",
    contact: contactError(values.contact),
    message: values.message.trim() ? "" : "Escribí tu consulta.",
  }
}

export default function ContactPage({ onBack }: { onBack: () => void }) {
  const [submitted, setSubmitted] = useState(false)
  const [values, setValues] = useState<Record<ContactField, string>>({
    name: "",
    contact: "",
    message: "",
  })
  const [errors, setErrors] = useState<Record<ContactField, string>>({
    name: "",
    contact: "",
    message: "",
  })

  function update(field: ContactField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: "" }))
    if (submitted) setSubmitted(false)
  }

  return (
    <main className="public-page contact-page">
      <section className="contact-content">
        <div className="contact-support">
          <PublicBackButton onBack={onBack} />
          <div className="contact-intro">
            <span>Contacto y ayuda</span>
            <h1>¿Necesitás ayuda?</h1>
            <p>
              Estamos para orientarte, ya sea que estés buscando una actividad o
              quieras sumar la propuesta de tu institución.
            </p>
          </div>
          <div className="contact-methods">
            <div>
              <span>
                <img src="/assets/3db6e.svg" alt="" />
              </span>
              <p>
                Correo electrónico
                <strong>contacto@astur.org.uy</strong>
              </p>
            </div>
            <div>
              <span>
                <img src="/assets/5732f.svg" alt="" />
              </span>
              <p>
                Teléfono
                <strong>2400 0000</strong>
              </p>
            </div>
          </div>
        </div>
        <form
          className="contact-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            const nextErrors = validate(values)
            setErrors(nextErrors)
            const firstInvalid = (Object.keys(nextErrors) as ContactField[]).find(
              (field) => nextErrors[field],
            )
            if (firstInvalid) {
              event.currentTarget
                .querySelector<HTMLElement>(`[name="${firstInvalid}"]`)
                ?.focus()
              return
            }
            setValues({ name: "", contact: "", message: "" })
            setSubmitted(true)
          }}
        >
          <div>
            <h2>{submitted ? "¡Consulta enviada!" : "Escribinos"}</h2>
            <p>
              {submitted
                ? "Gracias por escribirnos. Te responderemos a la brevedad."
                : "Dejanos tu consulta y te respondemos a la brevedad."}
            </p>
          </div>
          <label>
            Nombre
            <input
              name="name"
              placeholder="Tu nombre"
              autoComplete="name"
              required
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "contact-name-error" : undefined}
              style={errors.name ? errorBorder : undefined}
            />
            {errors.name && (
              <span id="contact-name-error" className="registration-error" role="alert">
                {errors.name}
              </span>
            )}
          </label>
          <label>
            Email o celular
            <input
              name="contact"
              placeholder="nombre@correo.com o 099 123 456"
              autoComplete="email"
              required
              value={values.contact}
              onChange={(event) => update("contact", event.target.value)}
              aria-invalid={Boolean(errors.contact)}
              aria-describedby={
                errors.contact ? "contact-contact-error" : undefined
              }
              style={errors.contact ? errorBorder : undefined}
            />
            {errors.contact && (
              <span
                id="contact-contact-error"
                className="registration-error"
                role="alert"
              >
                {errors.contact}
              </span>
            )}
          </label>
          <label>
            Mensaje
            <textarea
              name="message"
              placeholder="¿En qué podemos ayudarte?"
              required
              value={values.message}
              onChange={(event) => update("message", event.target.value)}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={
                errors.message ? "contact-message-error" : undefined
              }
              style={errors.message ? errorBorder : undefined}
            />
            {errors.message && (
              <span
                id="contact-message-error"
                className="registration-error"
                role="alert"
              >
                {errors.message}
              </span>
            )}
          </label>
          <button type="submit">
            {submitted ? "Enviar otra consulta" : "Enviar consulta"}
            <img src="/assets/b6576.svg" alt="" />
          </button>
        </form>
      </section>
      <section className="contact-map-section">
        <div>
          <span>Dónde encontrarnos</span>
          <h2>Nuestra ubicación</h2>
          <p>Fundación Astur · Montevideo, Uruguay</p>
        </div>
        <div className="contact-map">
          <span>
            <img src="/assets/849d2.svg" alt="" />
          </span>
          <strong>Fundación Astur, Montevideo</strong>
          <small>Mapa interactivo</small>
        </div>
      </section>
    </main>
  )
}
