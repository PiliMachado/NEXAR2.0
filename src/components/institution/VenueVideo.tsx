import { useMediaUrl } from "@/lib/verification"

/** Reproduce el video del lugar guardado en IndexedDB. */
export default function VenueVideo({ id, label }: { id: string; label: string }) {
  const { url, missing } = useMediaUrl(id)
  if (missing) {
    return (
      <p className="inst-venue-video-missing">
        El video se cargó en otro dispositivo y no está disponible acá.
      </p>
    )
  }
  if (!url) return <div className="inst-venue-video-loading">Cargando video…</div>
  return (
    <video className="inst-venue-video" src={url} controls playsInline preload="metadata" aria-label={label} />
  )
}
