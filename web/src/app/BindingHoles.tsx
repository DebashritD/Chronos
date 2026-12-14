import type { CSSProperties } from 'react'
import { useBindingState } from './bindingState'
import { syncStatusText } from './SyncStatus'
import { useSyncState } from './useSyncState'

/** Spacing of the punched holes; matches `.binding` in index.css. */
const HOLE_PITCH = 22

export type HolesMode = 'hollow' | 'fill' | 'ripple' | 'pulse'

/**
 * The binding's punched holes as a status light, over the header (the nearest positioned box) so nothing moves.
 * Offline they go hollow; a pull fills them hole by hole; a refresh or an upload ripples through them; a waking
 * server makes them breathe. Phones only: the desktop binding has no holes.
 */
export function BindingHoles() {
  const { online, pending } = useSyncState()
  const { pull, refreshing, waking } = useBindingState()
  const mode: HolesMode | null = !online ? 'hollow'
    : refreshing ? 'ripple'
      : pull > 0 ? 'fill'
        : pending > 0 ? 'ripple'
          : waking ? 'pulse'
            : null
  if (mode === null) return null

  let style: CSSProperties | undefined
  if (mode === 'fill') {
    const holes = Math.floor(pull * (Math.ceil(window.innerWidth / HOLE_PITCH) + 1))
    style = { maskSize: `${holes * HOLE_PITCH + HOLE_PITCH / 2}px 100%` }
  }
  return (
    <>
      {online && pending > 0 && <span className="sr-only">{syncStatusText(online, pending)}</span>}
      <div aria-hidden="true" data-testid="binding-holes" data-mode={mode} style={style}
        className="binding-holes pointer-events-none absolute inset-0 md:hidden" />
    </>
  )
}

export default BindingHoles
