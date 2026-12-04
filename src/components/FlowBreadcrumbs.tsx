import { type Activity } from "@/types"

export default function FlowBreadcrumbs({
  activity,
  current,
}: {
  activity: Activity
  current: string
}) {
  return (
    <div className="flow-breadcrumbs">
      <span>Actividades</span>
      <img src="/assets/f9118.svg" alt="" />
      <span>{activity.name}</span>
      <img src="/assets/f9118.svg" alt="" />
      <strong>{current}</strong>
    </div>
  )
}
