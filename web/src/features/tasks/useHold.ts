import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'
import { HOLD_MS } from './useDragReorder'

const SLOP_PX = 8

/**
 * Touch-and-hold (or right-click) calls `onHold`. The click that ends a hold is swallowed,
 * so holding over a checkbox doesn't also toggle it. Moving first leaves the touch to the page scroll.
 */
export function useHold(onHold: () => void) {
  const timer = useRef<number | undefined>(undefined)
  const start = useRef({ x: 0, y: 0 })
  const held = useRef(false)
  const cancel = () => { window.clearTimeout(timer.current); timer.current = undefined }
  useEffect(() => cancel, [])
  return {
    onPointerDown(e: PointerEvent) {
      held.current = false
      start.current = { x: e.clientX, y: e.clientY }
      cancel()
      timer.current = window.setTimeout(() => { held.current = true; timer.current = undefined; onHold() }, HOLD_MS)
    },
    onPointerMove(e: PointerEvent) {
      if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > SLOP_PX) cancel()
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onClickCapture(e: MouseEvent) {
      if (!held.current) return
      held.current = false
      e.preventDefault()
      e.stopPropagation()
    },
    onContextMenu(e: MouseEvent) {
      e.preventDefault()
      if (!held.current) onHold()
    },
  }
}
