import { useEffect } from "react"

export default function ConsultationModal({
  onClose,
  onHome,
}: {
  onClose: () => void
  onHome: () => void
}) {
  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", closeOnEscape)
    return () => window.removeEventListener("keydown", closeOnEscape)
  }, [onClose])

  return (
    <div
      className="consultation-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consultation-title"
    >
      <section className="consultation-modal">
        <div className="consultation-label">
          <span>
            <img src="/assets/06909.svg" alt="" />
          </span>
          NEXAR COMUNIDAD
        </div>
        <h2 id="consultation-title">Te damos la bienvenida a Nexar!</h2>
        <div className="consultation-copy">
          <p>
            Ya sos parte de la comunidad{" "}
            <strong>donde cada uno tiene algo para enseñar y algo para aprender</strong>,
            ¡una conexión a la vez!
            <br />
            Recibimos tu solicitud y ahora nuestro equipo se pone las pilas para
            contactarte.
          </p>
          <p>
            Te escribimos por email con los próximos pasos, y también te
            contactamos por WhatsApp porque acá nos gusta nexear rápido.
          </p>
        </div>
        <div className="consultation-actions">
          <button onClick={onClose}>
            Genial, explora más actividades!
            <img src="/assets/87f08.svg" alt="" />
          </button>
          <button onClick={onHome}>Volver al inicio</button>
        </div>
      </section>
    </div>
  )
}
