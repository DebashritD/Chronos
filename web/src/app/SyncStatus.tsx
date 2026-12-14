import { useProfile } from '../features/profile/useProfile'
import { useSyncState } from './useSyncState'

export function syncStatusText(online: boolean, pending: number): string | null {
  if (online) return pending > 0 ? `Syncing ${pending}…` : null
  return pending > 0 ? `Offline · ${pending} waiting to sync` : 'Offline'
}

/**
 * Dim "Offline" note on the page's date line; uploads show as the ripple on the binding instead.
 * By default it floats at the top-right of the nearest `relative` parent; while the profile switch holds that
 * corner, it takes its own right-aligned line.
 */
export function SyncStatus({ className }: { className?: string }) {
  const { workOn } = useProfile()
  const { online, pending } = useSyncState()
  if (online) return null
  const place = className ?? (workOn ? 'mt-1 text-right' : 'absolute top-0 right-0')
  return <p className={`${place} font-mono text-[12px] text-muted`}>{syncStatusText(online, pending)}</p>
}

export default SyncStatus
