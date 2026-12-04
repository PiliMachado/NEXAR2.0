import { useState } from "react"
import PublicBackButton from "@/components/PublicBackButton"
import { frequentlyAskedQuestions, howSteps } from "@/data/howItWorks"

export default function HowItWorksPage({
  onBack,
  onExplore,
}: {
  onBack: () => void
  onExplore: () => void
}) {
  const [openQuestions, setOpenQuestions] = useState<number[]>(
    frequentlyAskedQuestions.map((_, index) => index),
  )

  return (
    <main className="public-page how-page">
      <section className="how-content">
        <div className="how-intro">
          <PublicBackButton onBack={onBack} />
          <span>Simple y sin registro</span>
          <h1>Cómo funciona la plataforma</h1>
          <p>
            Encontrá una propuesta cercana y toda la información que necesitás
            para participar.
          </p>
        </div>
        <div className="how-steps">
          {howSteps.map((step) => (
            <article key={step.step}>
              <div>
                <span>
                  <img src={step.icon} alt="" />
                </span>
                <strong>{step.step}</strong>
              </div>
              <h2>{step.title}</h2>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
        <section className="how-cta">
          <div>
            <strong>¿Empezamos?</strong>
            <span>Explorá actividades abiertas en Montevideo.</span>
          </div>
          <button onClick={onExplore}>Buscar actividades</button>
        </section>
        <section className="faq-section">
          <div className="faq-heading">
            <span>Preguntas frecuentes</span>
            <h2>Antes de empezar</h2>
            <p>
              Resolvemos las dudas más comunes para que puedas usar la plataforma
              con tranquilidad.
            </p>
          </div>
          <div className="faq-list">
            {frequentlyAskedQuestions.map((item, index) => {
              const open = openQuestions.includes(index)
              return (
                <article key={item.question}>
                  <button
                    onClick={() =>
                      setOpenQuestions((current) =>
                        open
                          ? current.filter((itemIndex) => itemIndex !== index)
                          : [...current, index],
                      )
                    }
                    aria-expanded={open}
                  >
                    <strong>{item.question}</strong>
                    <span className={open ? "open" : ""}>
                      <img src="/assets/faq-chevron.svg" alt="" />
                    </span>
                  </button>
                  {open && <p>{item.answer}</p>}
                </article>
              )
            })}
          </div>
        </section>
      </section>
    </main>
  )
}
