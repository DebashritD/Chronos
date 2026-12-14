import { useMutationState } from '@tanstack/react-query'
import { isQueuedChange } from '../features/tasks/queue'
import { useOnline } from '../lib/useOnline'

/** Whether we're online, and how many queued changes are still uploading or waiting. */
export function useSyncState(): { online: boolean; pending: number } {
  const online = useOnline()
  const pending = useMutationState({ filters: { predicate: isQueuedChange, status: 'pending' } }).length
  return { online, pending }
}
