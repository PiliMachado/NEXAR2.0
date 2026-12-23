/** Descarga una lista como CSV (se abre en Excel o Google Sheets). */
export function downloadCsv(fileName: string, rows: string[][]) {
  const text = rows
    .map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(";"))
    .join("\r\n")
  // BOM para que Excel lea bien los acentos.
  const blob = new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function formatAdminDate(iso?: string, withTime = false) {
  if (!iso) return "Sin fecha"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "Sin fecha"
  return date.toLocaleDateString("es-UY", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  })
}

export function matches(query: string, ...values: string[]) {
  const clean = (text: string) =>
    text.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  const needle = clean(query.trim())
  return !needle || values.some((value) => clean(value).includes(needle))
}
