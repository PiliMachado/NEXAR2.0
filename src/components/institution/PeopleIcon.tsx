/** Ícono de personas (decorativo: siempre va acompañado de texto). */
export default function PeopleIcon({ size = 22 }: { size?: number }) {
  return (
    <svg
      className="inst-people-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6.2 6.5-6.2s6.5 2.6 6.5 6.2" />
      <path d="M16 4.8a3.4 3.4 0 0 1 0 6.5" />
      <path d="M18 14.2c2.2.7 3.5 2.8 3.5 5.8" />
    </svg>
  )
}
