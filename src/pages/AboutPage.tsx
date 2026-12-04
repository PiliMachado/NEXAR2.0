import { catalogActivities } from "@/catalog"
import PublicBackButton from "@/components/PublicBackButton"

export default function AboutPage({
  onBack,
  onContact,
}: {
  onBack: () => void
  onContact: () => void
}) {
  return (
    <main className="public-page about-page">
      <section className="about-story">
        <div className="about-story-copy">
          <PublicBackButton onBack={onBack} />
          <div className="public-eyebrow">
            <span />
            Sobre Fundación Astur
          </div>
          <h1>Una sociedad donde todas las edades cuentan</h1>
          <p>
            Fundación Astur — ONG uruguaya fundada en 2009, dedicada al
            envejecimiento activo, los cuidados y la inclusión social de las
            personas mayores.
          </p>
          <p className="muted">
            Presidida por el Cr. Enrique Iglesias, mantiene convenios con BPS,
            CASMU, BID y MIDES a través de Inmayores.
          </p>
        </div>
        <figure className="about-story-image">
          <img src="/assets/39ca7.png" alt="Sede de Fundación Astur" />
          <figcaption>Participación, aprendizaje y vínculo</figcaption>
        </figure>
      </section>
      <section className="about-metrics">
        <h2>Nuestro trabajo en cifras</h2>
        <div>
          {[
            [String(new Date().getFullYear() - 2009), "años de trayectoria"],
            [String(catalogActivities.length), "actividades activas"],
            ["4", "convenios institucionales"],
          ].map(([value, label]) => (
            <article key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </article>
          ))}
        </div>
      </section>
      <section className="institution-cta">
        <div>
          <strong>¿Tu organización ofrece actividades?</strong>
          <span>Sumala al directorio y acercala a más personas.</span>
        </div>
        <button onClick={onContact}>Sumar mi institución</button>
      </section>
    </main>
  )
}
