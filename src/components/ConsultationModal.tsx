import useDialog from "@/lib/useDialog"

/** Moderador: a quién anotó y a quién va a llamar la institución. */
export type ConsultationCompanion = {
  /** Nombre corto de la persona acompañada ("María"). */
  seniorName: string
  activityName: string
  /** "inscripcion": quedó anotada; "consulta": pidió el precio; "chat": quiere hablar. */
  kind: "inscripcion" | "consulta" | "chat"
  /** true si la institución llama a la persona mayor directamente. */
  contactIsSenior: boolean
  /** Celular al que llaman (del moderador o de la persona). */
  contactPhone?: string
  /** true: la persona mayor se anotó ella misma (sin moderador). */
  self?: boolean
}

export default function ConsultationModal({
  onClose,
  onHome,
  companion,
}: {
  onClose: () => void
  onHome: () => void
  companion?: ConsultationCompanion
}) {
  const dialogRef = useDialog<HTMLElement>(onClose)

  let title = "¡Te damos la bienvenida a NEXAR!"
  let body = null
  if (companion?.self) {
    const { activityName, kind, contactPhone } = companion
    const phone = contactPhone ? ` al ${contactPhone}` : ""
    title =
      kind === "inscripcion"
        ? `¡Listo! Te anotaste en ${activityName}`
        : kind === "consulta"
          ? `¡Listo! Pedimos el precio de ${activityName}`
          : "¡Listo! Le avisamos a la institución"
    body = (
      <div className="consultation-copy">
        <p>
          <strong>La institución te va a llamar{phone}</strong>{" "}
          {kind === "inscripcion"
            ? "para confirmar tu lugar y contarte los detalles."
            : kind === "consulta"
              ? "para contarte el precio y cómo anotarte."
              : `para hablar sobre ${activityName}.`}
        </p>
        <p>
          {kind === "inscripcion"
            ? "La vas a ver en tu perfil, en \"Actividades realizadas\". También podés entrar al grupo de la actividad para charlar con las demás personas."
            : "También te escribimos por email con los próximos pasos."}
        </p>
      </div>
    )
  } else if (companion) {
    const { seniorName, activityName, kind, contactIsSenior, contactPhone } = companion
    const phone = contactPhone ? ` al ${contactPhone}` : ""
    const contactLine = (
      <strong>
        {contactIsSenior
          ? `La institución va a contactar a ${seniorName}${phone}`
          : `La institución te va a contactar a vos${phone}`}
      </strong>
    )
    title =
      kind === "inscripcion"
        ? `¡Listo! Anotaste a ${seniorName} en ${activityName}`
        : kind === "consulta"
          ? `¡Listo! Consultamos el precio para ${seniorName}`
          : "¡Listo! Le avisamos a la institución"
    body = (
      <div className="consultation-copy">
        <p>
          {kind === "inscripcion" ? (
            <>{contactLine} para confirmar el lugar y contar los detalles.</>
          ) : kind === "consulta" ? (
            <>
              Le pedimos el precio de <strong>{activityName}</strong>.{" "}
              {contactLine}.
            </>
          ) : (
            <>
              Le contamos que querés hablar sobre <strong>{activityName}</strong>{" "}
              para {seniorName}. {contactLine}.
            </>
          )}
        </p>
        <p>
          {kind === "inscripcion"
            ? `La vas a ver en tu perfil, en "Actividades de ${seniorName}".`
            : "También te escribimos por email con los próximos pasos."}
        </p>
      </div>
    )
  }

  return (
    <div
      className="consultation-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consultation-title"
    >
      <section className="consultation-modal" ref={dialogRef}>
        <div className="consultation-label">
          <span>
            <img src="/assets/06909.svg" alt="" />
          </span>
          NEXAR COMUNIDAD
        </div>
        <h2 id="consultation-title">{title}</h2>
        {body ?? (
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
        )}
        <div className="consultation-actions">
          <button type="button" onClick={onClose}>
            ¡Genial, explorá más actividades!
            <img src="/assets/87f08.svg" alt="" />
          </button>
          <button type="button" onClick={onHome}>Volver al inicio</button>
        </div>
      </section>
    </div>
  )
}
