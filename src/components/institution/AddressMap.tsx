import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import "@/styles/map.css"

const MONTEVIDEO: [number, number] = [-34.9011, -56.1645]

/**
 * Mapa para confirmar la dirección de la sede. El pin se puede arrastrar,
 * o se toca el mapa para ponerlo donde corresponde.
 */
export default function AddressMap({
  point,
  onPick,
  label,
}: {
  point: [number, number] | null
  onPick: (lat: number, lon: number) => void
  label: string
}) {
  const element = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const onPickRef = useRef(onPick)
  onPickRef.current = onPick

  const pinIcon = L.divIcon({
    className: "nexar-pin-icon",
    html: '<span class="nexar-search-pin" aria-hidden="true">📍</span>',
    iconSize: [44, 44],
    iconAnchor: [22, 40],
  })

  function placeMarker(map: L.Map, lat: number, lon: number) {
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lon])
      return
    }
    const marker = L.marker([lat, lon], {
      icon: pinIcon,
      draggable: true,
      keyboard: true,
      title: "Ubicación de la sede (arrastrala si no es correcta)",
    }).addTo(map)
    marker.on("dragend", () => {
      const position = marker.getLatLng()
      onPickRef.current(position.lat, position.lng)
    })
    markerRef.current = marker
  }

  useEffect(() => {
    if (!element.current) return
    const map = L.map(element.current, { zoomControl: true, attributionControl: true }).setView(
      point ?? MONTEVIDEO,
      point ? 16 : 12,
    )
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map)
    map.on("click", (event: L.LeafletMouseEvent) => {
      placeMarker(map, event.latlng.lat, event.latlng.lng)
      onPickRef.current(event.latlng.lat, event.latlng.lng)
    })
    if (point) placeMarker(map, point[0], point[1])
    mapRef.current = map
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(element.current)
    return () => {
      observer.disconnect()
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // El mapa se crea una vez; los cambios de punto se aplican abajo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !point) return
    placeMarker(map, point[0], point[1])
    map.setView(point, Math.max(map.getZoom(), 16))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [point?.[0], point?.[1]])

  return <div ref={element} className="inst-map inst-address-map" role="application" aria-label={label} />
}
