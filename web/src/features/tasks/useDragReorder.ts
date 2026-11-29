import { useEffect, useRef, useState } from 'react'

export const HOLD_MS = 400
const SLOP_PX = 8
const EDGE_PX = 64
const SCROLL_STEP = 8

/** The index the dragged row lands at: how many other rows' midpoints its centre has passed. */
export function dropIndex(center: number, midpoints: number[]): number {
  return midpoints.filter((m) => m < center).length
}

export interface DragState {
  id: string
  from: number
  to: number
  dy: number
  height: number
}

/** How far a row that isn't being dragged slides to open the gap. */
export function shiftFor(index: number, drag: DragState | null): number {
  if (!drag || index === drag.from) return 0
  if (drag.from < drag.to && index > drag.from && index <= drag.to) return -drag.height
  if (drag.to < drag.from && index >= drag.to && index < drag.from) return drag.height
  return 0
}

interface Session {
  row: HTMLElement
  id: string
  x: number
  y: number
  timer: number | undefined
  lifted: boolean
  moved: boolean
  scroll: number
  lastY: number
  frame: number | undefined
  center: number
  midpoints: number[]
  from: number
  height: number
}

/**
 * Hold a row (`[data-drag]` carrying `data-task-id`) to lift it; move to drag it, or let go in place to tap it.
 * Moving before the hold ends leaves the touch to the row swipe and the page scroll. Once lifted, touches stop here.
 * `ref` is a callback ref, so a list that mounts later (Later appears once tasks load) still gets the listeners.
 */
export function useDragReorder(
  onDrop: (id: string, to: number) => void,
  onHoldTap: (id: string) => void,
): { drag: DragState | null; ref: (list: HTMLElement | null) => void } {
  const [drag, setDrag] = useState<DragState | null>(null)
  const [list, ref] = useState<HTMLElement | null>(null)
  const latest = useRef({ onDrop, onHoldTap })
  useEffect(() => {
    latest.current = { onDrop, onHoldTap }
  })

  useEffect(() => {
    if (!list) return
    let s: Session | null = null

    const rows = () => Array.from(list.querySelectorAll<HTMLElement>('[data-drag]'))
    const update = () => {
      if (!s) return
      const dy = s.lastY - s.y + window.scrollY - s.scroll
      setDrag({ id: s.id, from: s.from, to: dropIndex(s.center + dy, s.midpoints), dy, height: s.height })
    }
    const autoScroll = () => {
      if (!s?.lifted) return
      const step = s.lastY < EDGE_PX ? -SCROLL_STEP : s.lastY > window.innerHeight - EDGE_PX ? SCROLL_STEP : 0
      if (step) {
        window.scrollBy(0, step)
        update()
      }
      s.frame = requestAnimationFrame(autoScroll)
    }
    const end = () => {
      if (s) {
        window.clearTimeout(s.timer)
        if (s.frame !== undefined) cancelAnimationFrame(s.frame)
      }
      s = null
      setDrag(null)
    }

    const onStart = (e: TouchEvent) => {
      const row = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-drag]') : null
      if (!row || e.touches.length > 1 || !row.dataset.taskId) return
      const t = e.touches[0]
      const session: Session = {
        row, id: row.dataset.taskId, x: t.clientX, y: t.clientY, lastY: t.clientY, timer: undefined, lifted: false, moved: false,
        scroll: 0, frame: undefined, center: 0, midpoints: [], from: 0, height: 0,
      }
      session.timer = window.setTimeout(() => {
        const all = rows()
        const others = all.filter((r) => r !== row)
        const box = row.getBoundingClientRect()
        Object.assign(session, {
          lifted: true, scroll: window.scrollY, from: all.indexOf(row), height: box.height,
          center: box.top + box.height / 2 + window.scrollY,
          midpoints: others.map((r) => { const b = r.getBoundingClientRect(); return b.top + b.height / 2 + window.scrollY }),
        })
        navigator.vibrate?.(10)
        update()
        session.frame = requestAnimationFrame(autoScroll)
      }, HOLD_MS)
      s = session
    }
    const onMove = (e: TouchEvent) => {
      if (!s) return
      const t = e.touches[0]
      const far = Math.hypot(t.clientX - s.x, t.clientY - s.y) > SLOP_PX
      if (!s.lifted) {
        if (far) end()
        return
      }
      e.preventDefault()
      e.stopPropagation()
      s.lastY = t.clientY
      if (far) s.moved = true
      update()
    }
    const onEnd = (e: TouchEvent) => {
      if (!s) return
      const done = s
      const to = dropIndex(done.center + done.lastY - done.y + window.scrollY - done.scroll, done.midpoints)
      end()
      if (!done.lifted) return
      // Stops the row swipe seeing the release, and the tap that would open the editor.
      e.preventDefault()
      e.stopPropagation()
      if (!done.moved) latest.current.onHoldTap(done.id)
      else if (to !== done.from) latest.current.onDrop(done.id, to)
    }
    const onCancel = () => end()

    list.addEventListener('touchstart', onStart, { passive: true })
    list.addEventListener('touchmove', onMove, { passive: false })
    list.addEventListener('touchend', onEnd, { passive: false })
    list.addEventListener('touchcancel', onCancel)
    return () => {
      end()
      list.removeEventListener('touchstart', onStart)
      list.removeEventListener('touchmove', onMove)
      list.removeEventListener('touchend', onEnd)
      list.removeEventListener('touchcancel', onCancel)
    }
  }, [list])

  return { drag, ref }
}
