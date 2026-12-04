export default function Toast({ onView }: { onView: () => void }) {
  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="toast-check">✓</span>
      <span>Guardado en tu perfil</span>
      <button onClick={onView}>Ver mis guardados</button>
    </div>
  )
}
