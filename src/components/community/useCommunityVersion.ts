import { useEffect, useState } from "react"
import { onCommunityChange } from "@/lib/community"
import { onEnrollmentsChange } from "@/lib/enrollments"

/** Vuelve a dibujar cuando cambian asistencias, chats, amigos o inscripciones. */
export default function useCommunityVersion() {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const bump = () => setVersion((value) => value + 1)
    const offCommunity = onCommunityChange(bump)
    const offEnrollments = onEnrollmentsChange(bump)
    window.addEventListener("focus", bump)
    return () => {
      offCommunity()
      offEnrollments()
      window.removeEventListener("focus", bump)
    }
  }, [])
  return version
}
