import { useEffect, useRef, useState, type CSSProperties } from "react"
import { getMapPosition } from "@/lib/activities"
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
  const [zoom, setZoom] = useState(1)
  const selected =
    view.activities.find((activity) => activity.id === selectedId) ??
    view.activities[0]

  const dialogRef = useDialog<HTMLDivElement>(onClose)
  const [listExpanded, setListExpanded] = useState(false)

  const mapStyle = {
    "--map-scale": zoom,
  } as CSSProperties

  // Encuadre: calcula tamaño y posición del mapa para que todos los puntos queden visibles.
  const canvasRef = useRef<HTMLDivElement>(null)
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const element = canvasRef.current
    if (!element) return
    const update = () =>
      setCanvasSize({ width: element.clientWidth, height: element.clientHeight })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const mapAspect = 2000 / 1102
  const { width: canvasWidth, height: canvasHeight } = canvasSize
  const compact = canvasWidth < 640
  const insets = compact
    ? { top: 20, right: 64, bottom: 160, left: 20 }
    : { top: 80, right: 24, bottom: 24, left: 24 }
  const positions = view.activities.map(getMapPosition)
  const xs = positions.map(([x]) => x / 100)
  const ys = positions.map(([, y]) => y / 100)
  const minX = xs.length ? Math.min(...xs) : 0.3
  const maxX = xs.length ? Math.max(...xs) : 0.7
  const minY = ys.length ? Math.min(...ys) : 0.3
  const maxY = ys.length ? Math.max(...ys) : 0.7
  const spanX = Math.max(0.18, maxX - minX)
  const spanY = Math.max(0.18, maxY - minY)
  const availableWidth = Math.max(120, canvasWidth - insets.left - insets.right)
  const availableHeight = Math.max(120, canvasHeight - insets.top - insets.bottom)
  const coverWidth = Math.max(canvasWidth, canvasHeight * mapAspect)
  const fitWidth = Math.min(
    availableWidth / spanX,
    (availableHeight * mapAspect) / spanY,
  )
  const stageWidth = Math.max(canvasWidth, Math.min(fitWidth, coverWidth * 1.6))
  const stageHeight = stageWidth / mapAspect
  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  const targetX = insets.left + availableWidth / 2
  const targetY = insets.top + availableHeight / 2
  const clampOffset = (offset: number, stage: number, canvas: number) =>
    stage >= canvas
      ? Math.min(0, Math.max(canvas - stage, offset))
      : (canvas - stage) / 2
  const stageLeft = clampOffset(targetX - centerX * stageWidth, stageWidth, canvasWidth)
  // Si el mapa es más bajo que el panel, se centra en la zona libre (sin tapar con la tarjeta).
  const stageTop =
    stageHeight >= canvasHeight
      ? clampOffset(targetY - centerY * stageHeight, stageHeight, canvasHeight)
      : insets.top + (availableHeight - stageHeight) / 2
  const stageStyle = {
    left: stageLeft,
    top: stageTop,
    width: stageWidth,
    transform: `scale(${zoom})`,
    transformOrigin: `${canvasWidth / 2 - stageLeft}px ${canvasHeight / 2 - stageTop}px`,
    visibility: canvasWidth ? "visible" : "hidden",
  } as CSSProperties

  // Separa los marcadores que quedarían encimados para que cada uno se pueda tocar (44 px).
  const markerOffsets = spreadMarkers(positions, stageWidth, stageHeight, zoom)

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
                {view.activities.length}{" "}
                {view.activities.length === 1 ? "ubicación" : "actividades con ubicación"}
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

        <section className="nexar-map" style={mapStyle}>
          <div className="map-topbar">
            <div>
              <img src="/assets/e07eb.svg" alt="" />
              <span>{view.zone}</span>
            </div>
            <button onClick={onClose} aria-label="Cerrar mapa" data-autofocus>
              ×
            </button>
          </div>
          <div className="map-canvas" ref={canvasRef}>
            <img
              className="map-backdrop"
              src="/assets/montevideo-map.jpg"
              alt=""
              aria-hidden="true"
            />
            <div className="map-stage" style={stageStyle}>
            <img
              className="map-streets"
              src="/assets/montevideo-map.jpg"
              alt=""
              draggable={false}
            />
            <div className="map-markers">
              {view.activities.map((activity, index) => {
                const [x, y] = getMapPosition(activity)
                const [dx, dy] = markerOffsets[index] ?? [0, 0]
                const markerStyle = {
                  "--marker-x": `${x}%`,
                  "--marker-y": `${y}%`,
                  "--marker-dx": `${dx}px`,
                  "--marker-dy": `${dy}px`,
                } as CSSProperties
                return (
                  <button
                    key={activity.id}
                    className={
                      activity.id === selected?.id ? "map-marker selected" : "map-marker"
                    }
                    style={markerStyle}
                    onClick={() => setSelectedId(activity.id)}
                    aria-label={`${index + 1}. ${activity.name}, ${activity.place}`}
                  >
                    <span aria-hidden="true">{index + 1}</span>
                  </button>
                )
              })}
            </div>
            </div>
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
              <button
                onClick={() => setZoom((current) => Math.min(1.3, current + 0.1))}
                aria-label="Acercar"
              >
                +
              </button>
              <button
                onClick={() => setZoom((current) => Math.max(0.9, current - 0.1))}
                aria-label="Alejar"
              >
                −
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

/**
 * Relaja las posiciones (en px del escenario) para que ningún par de marcadores quede
 * a menos de 46 px en pantalla. Devuelve el desplazamiento de cada uno en px del escenario.
 */
function spreadMarkers(
  positions: [number, number][],
  stageWidth: number,
  stageHeight: number,
  zoom: number,
): [number, number][] {
  if (!stageWidth || positions.length < 2) return positions.map(() => [0, 0])
  const minDistance = 46 / zoom
  const margin = 24 / zoom
  const base = positions.map(([x, y]) => [(x / 100) * stageWidth, (y / 100) * stageHeight])
  const points = base.map(([x, y]) => [x, y])
  for (let iteration = 0; iteration < 80; iteration += 1) {
    let moved = false
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        let dx = points[j][0] - points[i][0]
        let dy = points[j][1] - points[i][1]
        let distance = Math.hypot(dx, dy)
        if (distance >= minDistance) continue
        if (distance < 0.01) {
          // Mismo punto: se abren en un ángulo estable según el índice.
          const angle = (j * 2.399) % (Math.PI * 2)
          dx = Math.cos(angle)
          dy = Math.sin(angle)
          distance = 1
        }
        const push = (minDistance - distance) / 2
        const ux = dx / distance
        const uy = dy / distance
        points[i][0] -= ux * push
        points[i][1] -= uy * push
        points[j][0] += ux * push
        points[j][1] += uy * push
        moved = true
      }
    }
    for (const point of points) {
      point[0] = Math.min(stageWidth - margin, Math.max(margin, point[0]))
      point[1] = Math.min(stageHeight - margin, Math.max(margin, point[1]))
    }
    if (!moved) break
  }
  return points.map(([x, y], index) => [
    Math.round(x - base[index][0]),
    Math.round(y - base[index][1]),
  ])
}
