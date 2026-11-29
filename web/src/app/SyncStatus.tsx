import { useMutationState } from '@tanstack/react-query'
import { isQueuedChange } from '../features/tasks/queue'
import { useOnline } from '../lib/useOnline'
import { useProfile } from '../features/profile/useProfile'

export function syncStatusText(online: boolean, pending: number): string | null {
  if (online) return pending > 0 ? `Syncing ${pending}…` : null
  return pending > 0 ? `Offline · ${pending} waiting to sync` : 'Offline'
}

/**
 * Dim note on the page's date line; hidden when online with nothing queued.
 * By default it floats at the top-right of the nearest `relative` parent, so it never moves the page.
 * While the profile switch holds that corner, it takes its own right-aligned line instead.
 */
export function SyncStatus({ className }: { className?: string }) {
  const { workOn } = useProfile()
  const online = useOnline()
  const pending = useMutationState({ filters: { predicate: isQueuedChange, status: 'pending' } }).length
  const text = syncStatusText(online, pending)
  if (text === null) return null
  return <p className={`${className ?? (workOn ? 'mt-1 text-right' : 'absolute top-0 right-0')} font-mono text-[12px] text-muted`}>{text}</p>
}

export default SyncStatus
