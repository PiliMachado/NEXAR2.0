import { useMemo, useState } from "react"
import { adminAccounts, type AdminAccountRow } from "@/lib/adminData"
import { downloadCsv, formatAdminDate, matches } from "@/components/admin/adminCsv"

const typeLabels: Record<AdminAccountRow["type"], string> = {
  senior: "Persona mayor",
  moderator: "Moderador",
  institution: "Institución",
}

type Filter = "all" | AdminAccountRow["type"]

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "senior", label: "Personas mayores" },
  { value: "moderator", label: "Moderadores" },
  { value: "institution", label: "Instituciones" },
]

/** Cuentas creadas en NEXAR y qué día se crearon. */
export default function AdminAccountsSection({ version }: { version: number }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rows = useMemo(() => adminAccounts(), [version])
  const [filter, setFilter] = useState<Filter>("all")
  const [query, setQuery] = useState("")
  const visible = rows.filter(
    (row) =>
      (filter === "all" || row.type === filter) &&
      matches(query, row.name, row.email, row.phone, ...row.detail),
  )

  function exportList() {
    downloadCsv("nexar-cuentas.csv", [
      ["Tipo", "Nombre", "Correo", "Celular", "Creada", "Detalle"],
      ...visible.map((row) => [
        typeLabels[row.type],
        row.name,
        row.email,
        row.phone,
        formatAdminDate(row.createdAt, true),
        row.detail.join(" · "),
      ]),
    ])
  }

  return (
    <section className="admin-section" aria-labelledby="admin-accounts-title">
      <div className="admin-section-head">
        <div>
          <h2 id="admin-accounts-title">Cuentas creadas</h2>
          <p className="admin-muted">
            Todas las cuentas de NEXAR, de la más nueva a la más vieja.
          </p>
        </div>
        <button
          type="button"
          className="inst-secondary-button"
          onClick={exportList}
          disabled={visible.length === 0}
        >
          Descargar lista (Excel)
        </button>
      </div>

      <div className="admin-toolbar">
        <div className="inst-filters" role="group" aria-label="Tipo de cuenta">
          {filters.map((item) => {
            const count =
              item.value === "all" ? rows.length : rows.filter((row) => row.type === item.value).length
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                className={filter === item.value ? "inst-filter selected" : "inst-filter"}
                onClick={() => setFilter(item.value)}
              >
                {item.label}
                <span className="inst-filter-count">{count}</span>
              </button>
            )
          })}
        </div>
        <label className="admin-search">
          <span>Buscar</span>
          <input
            className="inst-input"
            type="search"
            value={query}
            placeholder="Nombre, correo o celular"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="inst-empty small admin-empty">
          <p>{rows.length === 0 ? "Todavía no se creó ninguna cuenta." : "No hay cuentas que coincidan."}</p>
        </div>
      ) : (
        <ul className="admin-rows">
          {visible.map((row) => (
            <li key={row.id} className="admin-row">
              <div className="admin-row-main">
                <span className={`admin-type ${row.type}`}>{typeLabels[row.type]}</span>
                <strong>{row.name}</strong>
                {row.detail.map((line) => (
                  <span key={line} className="admin-muted">
                    {line}
                  </span>
                ))}
              </div>
              <div className="admin-row-contact">
                <span>{row.email || "—"}</span>
                <span>{row.phone || "—"}</span>
              </div>
              <div className="admin-row-date">
                <span className="admin-muted">Creada el</span>
                <strong>{formatAdminDate(row.createdAt)}</strong>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
