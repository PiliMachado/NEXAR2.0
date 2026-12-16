/** Datos de las actividades de la institución (lo completa el equipo del panel). */
export default function InstitutionDataPage({
  institutionName,
}: {
  institutionName: string
  onViewActivity?: (activitySlug: string) => void
  onBack?: () => void
}) {
  return (
    <main className="public-page">
      <h1>Datos de {institutionName}</h1>
    </main>
  )
}
