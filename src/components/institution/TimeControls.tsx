import Chip from "@/components/institution/Chip"
import {
  formatDuration,
  formatTime,
  minutesToTime,
  timeToMinutes,
} from "@/lib/institutionActivities"

const quickTimes = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "18:00"]
const quickDurations = [
  { minutes: 60, label: "1 h" },
  { minutes: 90, label: "1 h 30" },
  { minutes: 120, label: "2 h" },
]

const MIN_TIME = 7 * 60
const MAX_TIME = 22 * 60

/** Botones grandes de − / + con el valor en el medio. */
export function StepperControl({
  value,
  onMinus,
  onPlus,
  minusLabel,
  plusLabel,
  minusDisabled,
  plusDisabled,
  live = true,
}: {
  value: string
  onMinus: () => void
  onPlus: () => void
  minusLabel: string
  plusLabel: string
  minusDisabled?: boolean
  plusDisabled?: boolean
  live?: boolean
}) {
  return (
    <div className="inst-stepper">
      <button
        type="button"
        onClick={onMinus}
        disabled={minusDisabled}
        aria-label={minusLabel}
      >
        −
      </button>
      <output aria-live={live ? "polite" : undefined}>{value}</output>
      <button type="button" onClick={onPlus} disabled={plusDisabled} aria-label={plusLabel}>
        +
      </button>
    </div>
  )
}

export function StartTimeControl({
  value,
  onChange,
  compact = false,
  dayLabel = "",
}: {
  value: string | null
  onChange: (time: string) => void
  compact?: boolean
  dayLabel?: string
}) {
  const minutes = value ? timeToMinutes(value) : null
  const suffix = dayLabel ? ` del ${dayLabel}` : ""
  return (
    <div className="inst-time-control">
      <StepperControl
        value={value ? `${formatTime(value)} hs` : "--:--"}
        onMinus={() => onChange(minutesToTime(minutes === null ? 600 : Math.max(MIN_TIME, minutes - 15)))}
        onPlus={() => onChange(minutesToTime(minutes === null ? 600 : Math.min(MAX_TIME, minutes + 15)))}
        minusLabel={`15 minutos antes${suffix}`}
        plusLabel={`15 minutos después${suffix}`}
        minusDisabled={minutes !== null && minutes <= MIN_TIME}
        plusDisabled={minutes !== null && minutes >= MAX_TIME}
      />
      {!compact && (
        <div className="inst-chips" aria-label="Horas frecuentes">
          {quickTimes.map((time) => (
            <Chip key={time} selected={value === time} onClick={() => onChange(time)}>
              {formatTime(time)}
            </Chip>
          ))}
        </div>
      )}
    </div>
  )
}

export function DurationControl({
  value,
  onChange,
  dayLabel = "",
}: {
  value: number
  onChange: (minutes: number) => void
  dayLabel?: string
}) {
  const suffix = dayLabel ? ` del ${dayLabel}` : ""
  return (
    <div className="inst-time-control">
      <div className="inst-chips">
        {quickDurations.map((option) => (
          <Chip
            key={option.minutes}
            selected={value === option.minutes}
            onClick={() => onChange(option.minutes)}
            label={`Dura ${formatDuration(option.minutes)}${suffix}`}
          >
            {option.label}
          </Chip>
        ))}
        <Chip
          selected={value === 0}
          onClick={() => onChange(0)}
          label={`Sin hora de fin${suffix}`}
        >
          Sin hora de fin
        </Chip>
      </div>
      <StepperControl
        value={value === 0 ? "Sin hora de fin" : formatDuration(value)}
        onMinus={() => onChange(Math.max(15, value - 15))}
        onPlus={() => onChange(value === 0 ? 60 : Math.min(480, value + 15))}
        minusLabel={`15 minutos menos de duración${suffix}`}
        plusLabel={value === 0 ? `Poner una duración${suffix}` : `15 minutos más de duración${suffix}`}
        minusDisabled={value <= 15}
        plusDisabled={value >= 480}
      />
    </div>
  )
}
