import { useEffect, useRef, useState } from 'react'
import { subscribePending } from '../api/pending'
import { useOnline } from '../lib/useOnline'
import { setBindingState } from './bindingState'

const WAKE_DELAY_MS = 3000

/**
 * Once a request has been pending for at least 3 s (the cold-start case), says "Waking the server…" until all
 * requests settle. Phones see the binding's holes breathe (the words stay for screen readers); desktop, whose
 * binding has no holes, gets a toast.
 */
export function WakingNotice() {
  const online = useOnline()
  const [visible, setVisible] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return subscribePending((count) => {
      if (count > 0) {
        if (timerRef.current === null) {
          timerRef.current = setTimeout(() => {
            setVisible(true)
          }, WAKE_DELAY_MS)
        }
      } else {
        if (timerRef.current !== null) {
          clearTimeout(timerRef.current)
          timerRef.current = null
        }
        setVisible(false)
      }
    })
  }, [])

  const waking = visible && online
  useEffect(() => {
    setBindingState({ waking })
    return () => setBindingState({ waking: false })
  }, [waking])

  // Offline nothing is waking; the SyncStatus line says "Offline" instead.
  if (!visible || !online) {
    return null
  }

  return (
    <div
      role="status"
      className="max-md:sr-only fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 rounded-[10px] bg-ink px-4 py-2 font-mono text-[12px] text-paper shadow-[0_8px_24px_rgb(29_27_24/0.3)] md:bottom-4"
    >
      Waking the server…
    </div>
  )
}

export default WakingNotice
