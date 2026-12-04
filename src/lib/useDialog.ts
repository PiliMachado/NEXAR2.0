import { useEffect, useRef } from "react"

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type=\"hidden\"])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex=\"-1\"])",
].join(",")

function focusableIn(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) =>
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== "hidden",
  )
}

/**
 * Comportamiento accesible de un diálogo modal:
 * - al abrir, mueve el foco adentro (al primer [data-autofocus] visible o al primero enfocable);
 * - Tab y Shift+Tab quedan atrapados dentro del diálogo;
 * - Escape llama a onClose;
 * - al cerrar, devuelve el foco al elemento que lo abrió.
 */
export default function useDialog<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const container = ref.current
    if (!container) return
    const opener =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const initial =
      Array.from(container.querySelectorAll<HTMLElement>("[data-autofocus]")).find(
        (element) => element.getClientRects().length > 0,
      ) ??
      focusableIn(container)[0] ??
      container
    if (initial === container && !container.hasAttribute("tabindex")) {
      container.setAttribute("tabindex", "-1")
    }
    initial.focus({ preventScroll: true })

    function handleKeyDown(event: KeyboardEvent) {
      if (!container) return
      if (event.key === "Escape") {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== "Tab") return
      const items = focusableIn(container)
      if (items.length === 0) {
        event.preventDefault()
        container.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || !container.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !container.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      if (opener && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  return ref
}
