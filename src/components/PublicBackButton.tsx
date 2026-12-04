export default function PublicBackButton({ onBack }: { onBack: () => void }) {
  return (
    <button className="public-back" onClick={onBack}>
      <img src="/assets/b1bb5.svg" alt="" />
      Volver
    </button>
  )
}
