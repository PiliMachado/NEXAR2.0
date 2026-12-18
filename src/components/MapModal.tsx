import { useEffect, useMemo, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import "leaflet.markercluster"
import "leaflet.markercluster/dist/MarkerCluster.css"
import { activityCoordinates } from "@/lib/placeCoordinates"
import "@/styles/map.css"
import useDialog from "@/lib/useDialog"
import { type Activity, type MapView } from "@/types"

export default function MapModal({
  view,
  onClose,
  onOpenActivity,
}: {
  view: MapView
  onClose: () => void
  onOpenActivity: (activity: Activity) => void
}) {
  const [selectedId, setSelectedId] = useState(
    view.selectedId ?? view.activities[0]?.id,
  )
  const selected =
    view.activities.find((activity) => activity.id === selectedId) ??
    view.activities[0]

  const dialogRef = useDialog<HTMLDivElement>(onClose)
  const [listExpanded, setListExpanded] = useState(false)

  // --- Mapa real (OpenStreetMap + Leaflet) ---------------------------------
  const located = useMemo(
    () =>
      view.activities
        .map((activity, index) => ({ activity, index, point: activityCoordinates(activity) }))
        .filter((item): item is { activity: Activity; index: number; point: [number, number] } =>
          Boolean(item.point),
        ),
    [view.activities],
  )
  const mapElement = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef(new Map<string, L.Marker>())
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null)

  useEffect(() => {
    const element = mapElement.current
    if (!element) return
    const compact = element.clientWidth < 640
    const map = L.map(element, {
      zoomControl: false,
      attributionControl: true,
      minZoom: 11,
      maxZoom: 18,
      tap: true,
    } as L.MapOptions)
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map)

    const cluster = L.markerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      // Separa más los marcadores de una misma sede (miden 44 px).
      spiderfyDistanceMultiplier: 2,
      maxClusterRadius: 44,
      iconCreateFunction: (group) =>
        L.divIcon({
          className: "nexar-cluster-icon",
          // Píldora con texto, para no confundir con el número de una actividad.
          html: `<span>${group.getChildCount()} actividades</span>`,
          iconSize: [124, 44],
        }),
    })
    located.forEach(({ activity, index, point }) => {
      const marker = L.marker(point, {
        icon: L.divIcon({
          className: "nexar-pin-icon",
          html: `<span class="nexar-pin">${index + 1}</span>`,
          iconSize: [44, 44],
        }),
        title: `${index + 1}. ${activity.name}, ${activity.place}`,
        keyboard: true,
      })
      marker.on("click", () => setSelectedId(activity.id))
      markersRef.current.set(activity.id, marker)
      cluster.addLayer(marker)
    })
    map.addLayer(cluster)
    clusterRef.current = cluster
    mapRef.current = map

    const padding = compact
      ? { paddingTopLeft: [24, 24] as L.PointTuple, paddingBottomRight: [64, 170] as L.PointTuple }
      : { padding: [48, 48] as L.PointTuple }
    if (located.length > 1) {
      map.fitBounds(L.latLngBounds(located.map((item) => item.point)), { ...padding, maxZoom: 15 })
    } else if (located.length === 1) {
      map.setView(located[0].point, 15)
    } else {
      map.setView([-34.9011, -56.1645], 13)
    }
    // El panel puede cambiar de tamaño (lista agrandada, rotar el celular).
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(element)
    return () => {
      observer.disconnect()
      markersRef.current.clear()
      map.remove()
      mapRef.current = null
    }
  }, [located])

  // Marca el elegido y lo muestra (abre el grupo si está agrupado).
  useEffect(() => {
    markersRef.current.forEach((marker, id) => {
      marker.getElement()?.querySelector(".nexar-pin")?.classList.toggle("selected", id === selected?.id)
    })
    const marker = selected ? markersRef.current.get(selected.id) : undefined
    if (!marker || !clusterRef.current) return
    clusterRef.current.zoomToShowLayer(marker, () => {
      marker.getElement()?.querySelector(".nexar-pin")?.classList.add("selected")
      mapRef.current?.panTo(marker.getLatLng(), { animate: true })
    })
  }, [selected?.id])

  return (
    <div className="map-overlay" role="dialog" aria-modal="true" aria-label={view.title}>
      <div
        className={listExpanded ? "map-modal list-expanded" : "map-modal"}
        ref={dialogRef}
      >
        <aside className="map-results-panel">
          <div className="map-panel-heading">
            <div>
              <span className="map-eyebrow">MAPA DE ACTIVIDADES</span>
              <h2>{view.title}</h2>
              <p>
                {located.length}{" "}
                {located.length === 1 ? "actividad con ubicación" : "actividades con ubicación"}
              </p>
            </div>
            <button
              className="map-close-mobile"
              onClick={onClose}
              aria-label="Cerrar mapa"
              data-autofocus
            >
              ×
            </button>
          </div>
          <div className="map-zone-pill">
            <img src="/assets/e07eb.svg" alt="" />
            {view.zone}
            <span>✓</span>
          </div>
          {view.activities.length > 1 && (
            <button
              type="button"
              className="map-list-toggle"
              onClick={() => setListExpanded((current) => !current)}
              aria-expanded={listExpanded}
            >
              {listExpanded ? "Achicar la lista y ver el mapa" : "Agrandar la lista"}
              <span aria-hidden="true">⌄</span>
            </button>
          )}
          <div className="map-result-list">
            {view.activities.map((activity, index) => (
              <button
                key={activity.id}
                className={activity.id === selected?.id ? "map-result active" : "map-result"}
                onClick={() => setSelectedId(activity.id)}
              >
                <span className="map-result-number">{index + 1}</span>
                <span>
                  <small>{activity.category}</small>
                  <strong>{activity.name}</strong>
                  <span>{activity.place}</span>
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="nexar-map">
          <div className="map-topbar">
            <div>
              <img src="/assets/e07eb.svg" alt="" />
              <span>{view.zone}</span>
            </div>
            <button onClick={onClose} aria-label="Cerrar mapa" data-autofocus>
              ×
            </button>
          </div>
          <div className="map-canvas">
            <div ref={mapElement} className="nexar-leaflet" aria-label="Mapa de las actividades" />
            {selected && (
              <article
                className="map-activity-preview"
                role="button"
                tabIndex={0}
                onClick={() => onOpenActivity(selected)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault()
                    onOpenActivity(selected)
                  }
                }}
                aria-label={`Ver detalle de ${selected.name}`}
              >
                <img src={selected.image} alt="" />
                <div>
                  <small>{selected.category}</small>
                  <strong>{selected.name}</strong>
                  <span>{selected.place}</span>
                  <span className="map-preview-link">Ver actividad →</span>
                </div>
              </article>
            )}
            <div className="map-zoom" aria-label="Controles de zoom">
              <button onClick={() => mapRef.current?.zoomIn()} aria-label="Acercar">
                +
              </button>
              <button onClick={() => mapRef.current?.zoomOut()} aria-label="Alejar">
                −
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
