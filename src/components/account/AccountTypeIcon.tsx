import { type AccountType } from "@/lib/storage"

/** Íconos de línea para los tres tipos de cuenta (mismo trazo que el resto). */
export default function AccountTypeIcon({ type }: { type: AccountType }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {type === "senior" && (
        <>
          <circle cx="12" cy="7.5" r="3.5" />
          <path d="M5 20.5c.6-3.9 3.4-6 7-6s6.4 2.1 7 6" />
        </>
      )}
      {type === "moderator" && (
        <>
          <circle cx="8.5" cy="8" r="3" />
          <path d="M3 19.5c.5-3.3 2.6-5 5.5-5 1.4 0 2.6.4 3.5 1.2" />
          <path d="M16.5 20.5s-4-2.4-4-5.1a2.1 2.1 0 0 1 4-1 2.1 2.1 0 0 1 4 1c0 2.7-4 5.1-4 5.1Z" />
        </>
      )}
      {type === "institution" && (
        <>
          <path d="M3.5 9.5 12 4l8.5 5.5" />
          <path d="M5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8" />
          <path d="M3.5 20.5h17" />
        </>
      )}
    </svg>
  )
}
