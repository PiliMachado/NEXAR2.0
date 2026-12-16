export type DayCount = { date: Date; seats: number; inquiries: number }

const weekdayShort = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"]
const monthShort = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"]

function longLabel(date: Date) {
  return `${weekdayShort[date.getDay()]} ${date.getDate()} de ${monthShort[date.getMonth()]}`
}

/**
 * Barras por día (anotaciones + consultas apiladas). Hecho con CSS, sin
 * librerías. Para lectores de pantalla hay una tabla oculta con los mismos datos.
 */
export default function DailyEnrollmentsChart({ days }: { days: DayCount[] }) {
  const max = Math.max(1, ...days.map((day) => day.seats + day.inquiries))
  const totalSeats = days.reduce((sum, day) => sum + day.seats, 0)
  const totalInquiries = days.reduce((sum, day) => sum + day.inquiries, 0)

  return (
    <div className="inst-chart">
      <ul className="inst-chart-legend" aria-hidden="true">
        <li>
          <span className="inst-chart-swatch seats" /> Anotaciones ({totalSeats})
        </li>
        <li>
          <span className="inst-chart-swatch inquiries" /> Consultas ({totalInquiries})
        </li>
      </ul>

      <div className="inst-chart-plot" aria-hidden="true">
        {days.map((day, index) => {
          const total = day.seats + day.inquiries
          const isToday = index === days.length - 1
          return (
            <div key={day.date.toISOString()} className={isToday ? "inst-chart-col today" : "inst-chart-col"}>
              <div className="inst-chart-bar-area">
                <span className="inst-chart-value">{total > 0 ? total : ""}</span>
                <div className="inst-chart-stack" style={{ height: `calc((100% - 20px) * ${total / max})` }}>
                  {day.inquiries > 0 && (
                    <span className="inst-chart-inquiries" style={{ flexGrow: day.inquiries }} />
                  )}
                  {day.seats > 0 && <span className="inst-chart-seats" style={{ flexGrow: day.seats }} />}
                </div>
              </div>
              <span className="inst-chart-day">
                <span>{weekdayShort[day.date.getDay()].charAt(0).toUpperCase()}</span>
                <strong>{day.date.getDate()}</strong>
              </span>
            </div>
          )
        })}
      </div>
      <p className="inst-chart-caption" aria-hidden="true">
        La última barra, marcada, es hoy.
      </p>

      <div className="inst-visually-hidden">
      <table>
        <caption>Anotaciones y consultas por día, últimos 14 días</caption>
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col">Anotaciones</th>
            <th scope="col">Consultas</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date.toISOString()}>
              <th scope="row">{longLabel(day.date)}</th>
              <td>{day.seats}</td>
              <td>{day.inquiries}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  )
}
