import { useState } from "react"
import PublicBackButton from "@/components/PublicBackButton"

export default function ContactPage({ onBack }: { onBack: () => void }) {
  const [submitted, setSubmitted] = useState(false)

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
          onSubmit={(event) => {
            event.preventDefault()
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
            <input name="name" placeholder="Tu nombre" required />
          </label>
          <label>
            Mensaje
            <textarea
              name="message"
              placeholder="¿En qué podemos ayudarte?"
              required
            />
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
