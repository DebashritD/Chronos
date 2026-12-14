import { onlineManager, useQueryClient } from '@tanstack/react-query'
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { setBindingState } from './bindingState'
import { PULL_TRIGGER, pullDistance } from './useTabSwipe'

export const MIN_SPIN_MS = 400
export const OFFLINE_MS = 1200

export interface PullToRefreshHandle {
  move(dy: number): void
  release(dy: number): void
}

type Phase = 'idle' | 'pulling' | 'refreshing' | 'offline'

/**
 * Pull to refresh, driven by SwipeTabs through the handle. The binding's holes show it (they fill as you pull and
 * ripple while it refreshes); only a pull while offline gets a note, since nothing will happen.
 */
export function PullToRefresh({ ref }: { ref: Ref<PullToRefreshHandle> }) {
  const queryClient = useQueryClient()
  const [phase, setPhase] = useState<Phase>('idle')
  const busy = useRef(false)

  useEffect(() => () => setBindingState({ pull: 0, refreshing: false }), [])

  useImperativeHandle(ref, () => {
    function reset(): void {
      busy.current = false
      setPhase('idle')
      setBindingState({ pull: 0, refreshing: false })
    }
    return {
      move(dy) {
        if (busy.current) return
        setPhase('pulling')
        setBindingState({ pull: Math.min(pullDistance(dy) / PULL_TRIGGER, 1) })
      },
      release(dy) {
        if (busy.current) return
        if (pullDistance(dy) < PULL_TRIGGER) {
          reset()
          return
        }
        busy.current = true
        if (!onlineManager.isOnline()) {
          setPhase('offline')
          setTimeout(reset, OFFLINE_MS)
          return
        }
        setPhase('refreshing')
        setBindingState({ pull: 0, refreshing: true })
        const minimum = new Promise((resolve) => setTimeout(resolve, MIN_SPIN_MS))
        void Promise.allSettled([queryClient.refetchQueries({ type: 'active' }), minimum]).then(reset)
      },
    }
  }, [queryClient])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(2.75rem+env(safe-area-inset-top))] z-20 flex justify-center md:hidden">
      {phase === 'offline' && (
        <span className="rounded-full border border-rule-2 bg-paper px-3 py-1.5 font-mono text-[12px] text-muted shadow-[0_6px_18px_rgb(29_27_24/0.18)]">
          Offline
        </span>
      )}
      {phase === 'refreshing' && <span className="sr-only">Refreshing</span>}
    </div>
  )
}

export default PullToRefresh
