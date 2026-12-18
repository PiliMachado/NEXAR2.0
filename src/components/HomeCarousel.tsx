import { useEffect, useRef, useState } from "react"
import HomeActivityCard from "@/components/HomeActivityCard"
import { type HomeCarouselActivity } from "@/data/home"
import "@/styles/home-carousel.css"

/** Píxeles por segundo del giro automático. */
const SPEED = 28
/** Inclinación máxima de las tarjetas de los costados (grados). */
const MAX_TILT = 28

/**
 * Carrusel curvo que gira solo (como una cinta en un cilindro).
 * Se pausa al pasar el mouse, al tocarlo, al enfocar una tarjeta con el
 * teclado o con el botón "Pausar". Se puede arrastrar y usar las flechas.
 * Con "reducir movimiento" activado no gira solo.
 */
export default function HomeCarousel({
  activities,
  onOpen,
}: {
  activities: HomeCarouselActivity[]
  onOpen: (activity: HomeCarouselActivity) => void
}) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const offset = useRef(0)
  const target = useRef<number | null>(null)
  const hovering = useRef(false)
  const focused = useRef(false)
  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null)
  const reducedMotion = useRef(false)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  // Tres copias: la del medio es la "real" (enfocable); las otras completan la vuelta.
  const copies = [0, 1, 2]

  useEffect(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track) return
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    reducedMotion.current = media.matches

    let setWidth = 0
    let step = 0
    const measure = () => {
      const cards = track.querySelectorAll<HTMLElement>(".home-carousel-item")
      if (cards.length < 2) return
      step = cards[1].offsetLeft - cards[0].offsetLeft
      setWidth = step * activities.length
      if (offset.current === 0) offset.current = setWidth
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(viewport)

    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const still =
        pausedRef.current || hovering.current || focused.current || drag.current || reducedMotion.current
      if (target.current !== null) {
        const delta = target.current - offset.current
        offset.current += delta * Math.min(1, dt * 8)
        if (Math.abs(delta) < 0.5) {
          offset.current = target.current
          target.current = null
        }
      } else if (!still) {
        offset.current += SPEED * dt
      }
      // Vuelta infinita: siempre dentro de la copia del medio.
      if (setWidth > 0) {
        while (offset.current >= setWidth * 2) {
          offset.current -= setWidth
          if (target.current !== null) target.current -= setWidth
        }
        while (offset.current < setWidth) {
          offset.current += setWidth
          if (target.current !== null) target.current += setWidth
        }
      }
      track.style.transform = `translate3d(${-offset.current}px, 0, 0)`

      // Curva: las tarjetas de los costados se inclinan hacia el centro.
      const half = viewport.clientWidth / 2
      const items = track.querySelectorAll<HTMLElement>(".home-carousel-item")
      items.forEach((item) => {
        const center = item.offsetLeft - offset.current + item.offsetWidth / 2
        const n = Math.max(-1.4, Math.min(1.4, (center - half) / half))
        const tilt = -n * MAX_TILT
        const scale = 1 + Math.abs(n) * 0.09
        item.style.transform = `perspective(1200px) rotateY(${tilt.toFixed(2)}deg) scale(${scale.toFixed(3)})`
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const onMotionChange = () => (reducedMotion.current = media.matches)
    media.addEventListener("change", onMotionChange)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      media.removeEventListener("change", onMotionChange)
    }
  }, [activities.length])

  function moveBy(cards: number) {
    const track = trackRef.current
    const items = track?.querySelectorAll<HTMLElement>(".home-carousel-item")
    if (!items || items.length < 2) return
    const step = items[1].offsetLeft - items[0].offsetLeft
    target.current = (target.current ?? offset.current) + cards * step
  }

  function centerItem(item: HTMLElement) {
    const viewport = viewportRef.current
    if (!viewport) return
    target.current = item.offsetLeft + item.offsetWidth / 2 - viewport.clientWidth / 2
  }

  return (
    <div className="home-carousel">
      <div
        ref={viewportRef}
        className="home-carousel-viewport"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") hovering.current = true
        }}
        onPointerLeave={() => {
          hovering.current = false
        }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, start: offset.current, moved: false }
          target.current = null
        }}
        onPointerMove={(event) => {
          if (!drag.current) return
          const dx = event.clientX - drag.current.x
          if (Math.abs(dx) > 6) drag.current.moved = true
          if (drag.current.moved) offset.current = drag.current.start - dx
        }}
        onPointerUp={() => {
          // Pausa breve después de tocar, para poder elegir una tarjeta.
          window.setTimeout(() => (drag.current = null), 0)
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onClickCapture={(event) => {
          // Si fue un arrastre, no abrir la tarjeta.
          if (drag.current?.moved) {
            event.stopPropagation()
            event.preventDefault()
          }
        }}
        onFocus={(event) => {
          focused.current = true
          const item = (event.target as HTMLElement).closest<HTMLElement>(".home-carousel-item")
          if (item) centerItem(item)
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) focused.current = false
        }}
      >
        <div ref={trackRef} className="home-carousel-track">
          {copies.map((copy) =>
            activities.map((activity) => (
              <div
                key={`${copy}-${activity.id}`}
                className="home-carousel-item"
                // Solo la copia del medio se lee y se enfoca.
                aria-hidden={copy !== 1 || undefined}
                inert={copy !== 1 || undefined}
              >
                <HomeActivityCard activity={activity} onOpen={() => onOpen(activity)} />
              </div>
            )),
          )}
        </div>
      </div>

      <div className="home-carousel-controls">
        <button
          type="button"
          className="home-carousel-arrow"
          aria-label="Ver actividades anteriores"
          onClick={() => moveBy(-1)}
        >
          ←
        </button>
        <button
          type="button"
          className="home-carousel-pause"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? "▶ Seguir girando" : "❚❚ Pausar"}
        </button>
        <button
          type="button"
          className="home-carousel-arrow"
          aria-label="Ver más actividades"
          onClick={() => moveBy(1)}
        >
          →
        </button>
      </div>
    </div>
  )
}
