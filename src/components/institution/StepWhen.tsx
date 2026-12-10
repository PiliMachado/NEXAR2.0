import Chip from "@/components/institution/Chip"
import Field from "@/components/institution/Field"
import MonthCalendar from "@/components/institution/MonthCalendar"
import { DurationControl, StartTimeControl } from "@/components/institution/TimeControls"
import { type FormUpdater, type StepErrors } from "@/components/institution/wizardSteps"
import {
  daysLabel,
  formatLongDate,
  formatTimeRange,
  parseIsoDate,
  weekdayIndex,
  weekdayInitials,
  weekdayNames,
  weekdayPlurals,
  type ActivityKind,
  type InstitutionActivityForm,
  type TimeSlot,
} from "@/lib/institutionActivities"

const kindOptions: { value: ActivityKind; title: string; text: string }[] = [
  { value: "single", title: "Un solo día", text: "Una charla, una salida o un encuentro puntual." },
  { value: "course", title: "Curso con fecha de inicio y fin", text: "Tiene un comienzo y un cierre." },
  { value: "ongoing", title: "Todo el año (sin fecha de fin)", text: "Se hace siempre, semana a semana." },
]

const dayShortcuts = [
  { label: "De lunes a viernes", days: [0, 1, 2, 3, 4] },
  { label: "Martes y jueves", days: [1, 3] },
  { label: "Lunes, miércoles y viernes", days: [0, 2, 4] },
]

function sameDays(a: number[], b: number[]) {
  return [...a].sort().join(",") === [...b].sort().join(",")
}

export default function StepWhen({
  form,
  update,
  errors,
}: {
  form: InstitutionActivityForm
  update: FormUpdater
  errors: StepErrors
}) {
  const days = [...form.days].sort((a, b) => a - b)
  const usesDays = form.kind === "course" || form.kind === "ongoing"
  const perDay = usesDays && form.perDaySchedule && days.length > 1

  function chooseKind(kind: ActivityKind) {
    if (kind === form.kind) return
    if (kind === "single") {
      update({ kind, date: form.date ?? form.startDate, perDaySchedule: false })
    } else {
      update({
        kind,
        startDate: form.startDate ?? form.date,
        endDate: kind === "course" ? form.endDate : null,
      })
    }
  }

  function setDays(next: number[]) {
    const slots: Record<string, TimeSlot> = {}
    next.forEach((day) => {
      const existing = form.daySlots[String(day)]
      if (existing) slots[String(day)] = existing
      else if (form.startTime) slots[String(day)] = { start: form.startTime, duration: form.duration }
    })
    update({
      days: next,
      daySlots: slots,
      // "El primer … de cada mes" solo se ofrece con uno o dos días.
      frequency: next.length > 2 ? "weekly" : form.frequency,
    })
  }

  function toggleDay(day: number) {
    setDays(days.includes(day) ? days.filter((item) => item !== day) : [...days, day])
  }

  function setDaySlot(day: number, patch: Partial<TimeSlot>) {
    const current = form.daySlots[String(day)] ?? {
      start: form.startTime ?? "10:00",
      duration: form.duration,
    }
    update({ daySlots: { ...form.daySlots, [String(day)]: { ...current, ...patch } } })
  }

  function setPerDay(value: boolean) {
    if (value) {
      const slots: Record<string, TimeSlot> = {}
      days.forEach((day) => {
        slots[String(day)] = form.daySlots[String(day)] ?? {
          start: form.startTime ?? "10:00",
          duration: form.duration,
        }
      })
      update({ perDaySchedule: true, daySlots: slots })
    } else {
      update({ perDaySchedule: false })
    }
  }

  const singleWeekday = form.date ? weekdayIndex(parseIsoDate(form.date)) : null

  return (
    <>
      <Field id="kind" title="¿Qué tipo de actividad es?" error={errors.kind}>
        <div className="inst-option-cards three">
          {kindOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              className={form.kind === option.value ? "inst-option-card selected" : "inst-option-card"}
              aria-pressed={form.kind === option.value}
              onClick={() => chooseKind(option.value)}
            >
              <span className="inst-option-radio" aria-hidden="true" />
              <strong>{option.title}</strong>
              <span>{option.text}</span>
            </button>
          ))}
        </div>
      </Field>

      {form.kind === "single" && (
        <Field id="dates" title="Elegí el día" error={errors.dates}>
          <MonthCalendar
            mode="single"
            start={form.date}
            end={null}
            labelledBy="dates-title"
            onChange={(date) => update({ date })}
          />
          <p className="inst-selection" aria-live="polite">
            {form.date ? (
              <>
                Día elegido: <strong>{formatLongDate(form.date, true)}</strong>
              </>
            ) : (
              "Todavía no elegiste el día."
            )}
          </p>
          {singleWeekday !== null && (
            <div className="inst-note">
              <p>¿Se repite todas las semanas?</p>
              <button
                type="button"
                className="inst-secondary-button"
                onClick={() =>
                  update({
                    kind: "ongoing",
                    startDate: form.date,
                    days: [singleWeekday],
                    frequency: "weekly",
                  })
                }
              >
                Sí, todos los {weekdayPlurals[singleWeekday]}
              </button>
            </div>
          )}
        </Field>
      )}

      {form.kind === "course" && (
        <Field
          id="dates"
          title="¿Cuándo empieza y cuándo termina?"
          hint="Tocá primero el día de inicio y después el día de fin."
          error={errors.dates}
        >
          <MonthCalendar
            mode="range"
            start={form.startDate}
            end={form.endDate}
            labelledBy="dates-title"
            onChange={(startDate, endDate) => {
              const patch: Partial<InstitutionActivityForm> = { startDate, endDate }
              // Si todavía no eligió días, sugerimos el día de la semana del inicio.
              if (startDate && !endDate && form.days.length === 0) {
                patch.days = [weekdayIndex(parseIsoDate(startDate))]
              }
              update(patch)
            }}
          />
          <div className="inst-range-summary" aria-live="polite">
            <p>
              <span>Empieza</span>
              <strong>{form.startDate ? formatLongDate(form.startDate, true) : "Sin elegir"}</strong>
            </p>
            <p>
              <span>Termina</span>
              <strong>{form.endDate ? formatLongDate(form.endDate, true) : "Sin elegir"}</strong>
            </p>
          </div>
        </Field>
      )}

      {form.kind === "ongoing" && (
        <Field
          id="dates"
          title="¿Desde cuándo?"
          hint="Si ya empezó, no hace falta elegir fecha."
          optional
        >
          <MonthCalendar
            mode="single"
            start={form.startDate}
            end={null}
            labelledBy="dates-title"
            onChange={(startDate) => update({ startDate })}
          />
          <div className="inst-selection-row" aria-live="polite">
            <p className="inst-selection">
              {form.startDate ? (
                <>
                  Empieza el <strong>{formatLongDate(form.startDate, true)}</strong>
                </>
              ) : (
                "Sin fecha de inicio: ya está en marcha."
              )}
            </p>
            {form.startDate && (
              <button
                type="button"
                className="inst-link-button"
                onClick={() => update({ startDate: null })}
              >
                Quitar fecha
              </button>
            )}
          </div>
        </Field>
      )}

      {usesDays && (
        <Field id="days" title="¿Qué días de la semana?" error={errors.days}>
          <div className="inst-weekdays">
            {weekdayInitials.map((initial, index) => (
              <button
                key={initial}
                type="button"
                className={days.includes(index) ? "inst-weekday selected" : "inst-weekday"}
                aria-pressed={days.includes(index)}
                aria-label={weekdayNames[index]}
                onClick={() => toggleDay(index)}
              >
                <span aria-hidden="true">{initial}</span>
              </button>
            ))}
          </div>
          <div className="inst-chips">
            {dayShortcuts.map((shortcut) => (
              <Chip
                key={shortcut.label}
                selected={sameDays(days, shortcut.days)}
                onClick={() => setDays(shortcut.days)}
              >
                {shortcut.label}
              </Chip>
            ))}
          </div>

          {days.length > 0 && (
            <div className="inst-frequency">
              <p>¿Cada cuánto?</p>
              <div className="inst-chips">
                <Chip
                  large
                  selected={form.frequency === "weekly"}
                  onClick={() => update({ frequency: "weekly" })}
                >
                  {daysLabel(days, "weekly")}
                </Chip>
                {days.length <= 2 && (
                  <Chip
                    large
                    selected={form.frequency === "monthly"}
                    onClick={() => update({ frequency: "monthly", perDaySchedule: false })}
                  >
                    {daysLabel(days, "monthly")}
                  </Chip>
                )}
              </div>
            </div>
          )}
        </Field>
      )}

      {form.kind && (
        <Field
          id="time"
          title="Horario"
          hint="Usá − y + para mover de a 15 minutos, o tocá una hora."
          error={errors.time}
        >
          {usesDays && days.length > 1 && form.frequency === "weekly" && (
            <div className="inst-chips">
              <Chip selected={!form.perDaySchedule} onClick={() => setPerDay(false)}>
                Todos los días a la misma hora
              </Chip>
              <Chip selected={form.perDaySchedule} onClick={() => setPerDay(true)}>
                Cada día tiene su horario
              </Chip>
            </div>
          )}

          {!perDay && (
            <div className="inst-time-grid">
              <div>
                <p className="inst-subtitle" id="start-time-label">
                  Empieza a las
                </p>
                <StartTimeControl
                  value={form.startTime}
                  onChange={(startTime) => update({ startTime })}
                />
              </div>
              <div>
                <p className="inst-subtitle">Dura</p>
                <DurationControl
                  value={form.duration}
                  onChange={(duration) => update({ duration })}
                />
              </div>
            </div>
          )}

          {perDay && (
            <div className="inst-day-slots">
              {days.map((day) => {
                const slot = form.daySlots[String(day)]
                return (
                  <div key={day} className="inst-day-slot">
                    <h4>{weekdayPlurals[day].charAt(0).toUpperCase() + weekdayPlurals[day].slice(1)}</h4>
                    <div className="inst-time-grid">
                      <div>
                        <p className="inst-subtitle">Empieza a las</p>
                        <StartTimeControl
                          compact
                          dayLabel={weekdayNames[day]}
                          value={slot?.start ?? null}
                          onChange={(start) => setDaySlot(day, { start })}
                        />
                      </div>
                      <div>
                        <p className="inst-subtitle">Dura</p>
                        <DurationControl
                          dayLabel={weekdayNames[day]}
                          value={slot?.duration ?? form.duration}
                          onChange={(duration) => setDaySlot(day, { duration })}
                        />
                      </div>
                    </div>
                    {slot && (
                      <p className="inst-selection">
                        {slot.duration > 0 ? `De ${formatTimeRange(slot)}` : `Empieza a las ${formatTimeRange(slot)}, sin hora de fin`}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {!perDay && form.startTime && (
            <p className="inst-selection" aria-live="polite">
              {form.duration > 0 ? "Queda de " : "Empieza a las "}
              <strong>{formatTimeRange({ start: form.startTime, duration: form.duration })}</strong>
              {form.duration > 0 ? "" : ", sin hora de fin"}
            </p>
          )}
        </Field>
      )}
    </>
  )
}
