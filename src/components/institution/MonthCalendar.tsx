import { useState } from "react"
import { monthNames } from "@/lib/activities"
import {
  formatLongDate,
  parseIsoDate,
  toIsoDate,
  weekdayIndex,
  weekdayInitials,
  weekdayNames,
} from "@/lib/institutionActivities"

type CalendarProps = {
  /** "single": un día · "range": inicio y fin. */
  mode: "single" | "range"
  start: string | null
  end: string | null
  onChange: (start: string | null, end: string | null) => void
  labelledBy?: string
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

/** Calendario mensual grande, sin librerías. Lunes primero; los días pasados no se pueden elegir. */
export default function MonthCalendar({ mode, start, end, onChange, labelledBy }: CalendarProps) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayIso = toIsoDate(today)
  const firstMonth = startOfMonth(today)

  const [visible, setVisible] = useState(() =>
    startOfMonth(start ? parseIsoDate(start) : today),
  )

  const offset = weekdayIndex(visible)
  const daysInMonth = new Date(visible.getFullYear(), visible.getMonth() + 1, 0).getDate()
  const cells: (Date | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from(
      { length: daysInMonth },
      (_, index) => new Date(visible.getFullYear(), visible.getMonth(), index + 1),
    ),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const canGoBack = visible > firstMonth
  const monthTitle = `${monthNames[visible.getMonth()]} ${visible.getFullYear()}`

  function pick(iso: string) {
    if (mode === "single") {
      onChange(iso, null)
      return
    }
    if (start && !end && iso > start) {
      onChange(start, iso)
      return
    }
    onChange(iso, null)
  }

  function move(delta: number) {
    setVisible(new Date(visible.getFullYear(), visible.getMonth() + delta, 1))
  }

  return (
    <div className="inst-calendar" role="group" aria-labelledby={labelledBy}>
      <div className="inst-calendar-header">
        <button
          type="button"
          className="inst-calendar-nav"
          onClick={() => move(-1)}
          disabled={!canGoBack}
          aria-label="Mes anterior"
        >
          <span aria-hidden="true">‹</span>
          <span className="inst-calendar-nav-text">Anterior</span>
        </button>
        <h4 aria-live="polite">{monthTitle}</h4>
        <button
          type="button"
          className="inst-calendar-nav"
          onClick={() => move(1)}
          aria-label="Mes siguiente"
        >
          <span className="inst-calendar-nav-text">Siguiente</span>
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <div className="inst-calendar-grid">
        {weekdayInitials.map((initial, index) => (
          <abbr key={initial} title={weekdayNames[index]} className="inst-calendar-weekday">
            {initial}
          </abbr>
        ))}
        {cells.map((date, index) => {
          if (!date) return <span key={`empty-${index}`} aria-hidden="true" />
          const iso = toIsoDate(date)
          const past = iso < todayIso
          const isStart = iso === start
          const isEnd = iso === end
          const inRange = Boolean(start && end && iso > start && iso < end)
          const classes = ["inst-day"]
          if (isStart || isEnd) classes.push("selected")
          if (inRange) classes.push("in-range")
          if (mode === "range" && isStart && end) classes.push("range-start")
          if (isEnd) classes.push("range-end")
          if (iso === todayIso) classes.push("today")
          return (
            <button
              key={iso}
              type="button"
              className={classes.join(" ")}
              disabled={past}
              aria-pressed={isStart || isEnd}
              aria-label={`${formatLongDate(iso, true)}${iso === todayIso ? " (hoy)" : ""}${
                isStart && mode === "range" ? ", inicio" : ""
              }${isEnd ? ", fin" : ""}`}
              onClick={() => pick(iso)}
            >
              {date.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}
