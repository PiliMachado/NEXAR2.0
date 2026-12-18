import { useEffect, useMemo, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import "leaflet.markercluster"
import "leaflet.markercluster/dist/MarkerCluster.css"
import { activityCoordinates } from "@/lib/placeCoordinates"
import { getActivityNeighborhood } from "@/lib/activities"
import { institutionActivityExtra } from "@/lib/institutionActivities"
import { geocodeAddress, sameName } from "@/lib/geocode"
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
  // --- Buscar por barrio o dirección --------------------------------------
  const [barrio, setBarrio] = useState<string | null>(null)
  const [searchText, setSearchText] = useState("")
  const [searchState, setSearchState] = useState<
    { status: "idle" | "searching" | "notfound" | "error" } | { status: "found"; label: string; point: [number, number] }
  >({ status: "idle" })
  const barrioOf = (activity: Activity) =>
    institutionActivityExtra(activity.id)?.neighborhood ?? getActivityNeighborhood(activity)
  const barrios = useMemo(() => {
    const counts = new Map<string, number>()
    located.forEach(({ activity }) => {
      const name = barrioOf(activity)
      counts.set(name, (counts.get(name) ?? 0) + 1)
    })
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [located])
  const visible = useMemo(
    () => (barrio ? located.filter(({ activity }) => barrioOf(activity) === barrio) : located),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [located, barrio],
  )
  const listed = barrio
    ? visible.map(({ activity, index }) => ({ activity, index }))
    : view.activities.map((activity, index) => ({ activity, index }))

  function chooseBarrio(name: string | null) {
    setBarrio(name)
    setSearchState({ status: "idle" })
    const first = name ? located.find(({ activity }) => barrioOf(activity) === name) : undefined
    if (first) setSelectedId(first.activity.id)
  }

  async function search(text: string) {
    const clean = text.trim()
    if (!clean) return
    const match = barrios.find(([name]) => sameName(name, clean) || sameName(name.slice(0, clean.length), clean))
    if (match) {
      chooseBarrio(match[0])
      return
    }
    setSearchState({ status: "searching" })
    try {
      const result = await geocodeAddress(/montevideo/i.test(clean) ? clean : `${clean}, Montevideo`)
      if (!result) {
        setSearchState({ status: "notfound" })
        return
      }
      setBarrio(null)
      setSearchState({ status: "found", label: clean, point: [result.lat, result.lon] })
    } catch {
      setSearchState({ status: "error" })
    }
  }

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
    visible.forEach(({ activity, index, point }) => {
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
    if (visible.length > 1) {
      map.fitBounds(L.latLngBounds(visible.map((item) => item.point)), { ...padding, maxZoom: 15 })
    } else if (visible.length === 1) {
      map.setView(visible[0].point, 15)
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
  }, [visible])

  // Punto buscado por dirección: el mapa va hasta ahí y lo marca.
  useEffect(() => {
    const map = mapRef.current
    if (!map || searchState.status !== "found") return
    const pin = L.marker(searchState.point, {
      icon: L.divIcon({
        className: "nexar-pin-icon",
        html: '<span class="nexar-search-pin" aria-hidden="true">📍</span>',
        iconSize: [44, 44],
        iconAnchor: [22, 40],
      }),
      title: `Buscaste: ${searchState.label}`,
      zIndexOffset: 1000,
    }).addTo(map)
    map.flyTo(searchState.point, 16, { duration: 0.8 })
    return () => {
      pin.remove()
    }
  }, [searchState])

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
                {visible.length}{" "}
                {visible.length === 1 ? "actividad con ubicación" : "actividades con ubicación"}
                {barrio ? ` en ${barrio}` : ""}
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
          <form
            className="map-search"
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              void search(searchText)
            }}
          >
            <label htmlFor="map-search-input" className="map-search-label">
              Buscar por barrio o dirección
            </label>
            <div className="map-search-row">
              <input
                id="map-search-input"
                value={searchText}
                placeholder="Ej: Pocitos o Av. Italia 2500"
                onChange={(event) => setSearchText(event.target.value)}
              />
              <button type="submit">Buscar</button>
            </div>
            <p className="map-search-status" aria-live="polite">
              {searchState.status === "searching" && "Buscando en el mapa…"}
              {searchState.status === "notfound" && "No encontramos ese lugar. Probá con calle y número."}
              {searchState.status === "error" && "No pudimos buscar ahora. Elegí un barrio abajo."}
              {searchState.status === "found" && `📍 Te mostramos: ${searchState.label}`}
            </p>
            <div className="map-barrio-chips" aria-label="Barrios con actividades">
              <button
                type="button"
                className={barrio === null ? "map-barrio active" : "map-barrio"}
                aria-pressed={barrio === null}
                onClick={() => chooseBarrio(null)}
              >
                {view.zone}
              </button>
              {barrios.map(([name, count]) => (
                <button
                  key={name}
                  type="button"
                  className={barrio === name ? "map-barrio active" : "map-barrio"}
                  aria-pressed={barrio === name}
                  onClick={() => chooseBarrio(barrio === name ? null : name)}
                >
                  {name} <span>{count}</span>
                </button>
              ))}
            </div>
          </form>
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
            {listed.map(({ activity, index }) => (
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
