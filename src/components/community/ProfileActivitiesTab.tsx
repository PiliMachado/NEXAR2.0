import { type StoredAccount } from "@/lib/storage"
import { type Activity } from "@/types"

/** Pestaña "Actividades realizadas" + racha 🔥 (la completa el equipo de comunidad). */
export default function ProfileActivitiesTab(_props: {
  account: StoredAccount
  onOpenActivity: (activity: Activity) => void
}) {
  return <p>Actividades realizadas</p>
}
