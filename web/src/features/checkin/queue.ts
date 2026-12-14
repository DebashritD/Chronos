import type { Mutation, QueryClient } from '@tanstack/react-query'
import { authedSend } from '../../api/authedSend'
import { api } from '../../api/client'
import { ApiError } from '../../api/errors'
import type { Habit, WeekView } from '../../api/types'
import { showSyncToast } from '../../lib/syncToast'
import { AuthDiscardedError, authDiscarded } from './authGate'
import { patchWeek, type CheckInVars } from './patchWeek'

export const CHECK_IN_KEY = ['checkIn'] as const

/** Retries after a server error; a mark stuck behind a broken server would block the queue (and refetches on reconnect). */
const MAX_SERVER_ERROR_RETRIES = 8

async function send(vars: CheckInVars): Promise<void> {
  const path = `/api/habits/${vars.habitId}/check-ins/${vars.periodStart}`
  await authedSend(() => (vars.op === 'save' ? api.put(path, { color: vars.color, note: vars.note ?? null }) : api.del(path)))
}

function habitName(queryClient: QueryClient, habitId: number): string {
  const listed = queryClient.getQueriesData<Habit[]>({ queryKey: ['habits'] }).flatMap(([, data]) => data ?? [])
  const inWeeks = queryClient.getQueriesData<WeekView>({ queryKey: ['stats', 'week'] }).flatMap(([, data]) => data?.habits ?? [])
  return [...listed, ...inWeeks].find((h) => h.id === habitId)?.name ?? 'a habit'
}

/** Pending = queued offline, waiting for sign-in, or in flight. */
export function pendingCheckIns(queryClient: QueryClient): number {
  return queryClient.isMutating({ mutationKey: CHECK_IN_KEY })
}

/** Whether a mark for this habit is still queued or in flight, so the cached streak may not include it yet. */
export function hasPendingCheckIn(queryClient: QueryClient, habitId: number): boolean {
  return queryClient
    .getMutationCache()
    .findAll({ mutationKey: CHECK_IN_KEY, status: 'pending' })
    .some((mutation) => (mutation.state.variables as CheckInVars | undefined)?.habitId === habitId)
}

/** Refresh stats once, after the last queued mark (the settling one still counts as pending here). */
export function checkInSynced(queryClient: QueryClient): Promise<void> | undefined {
  if (pendingCheckIns(queryClient) > 1) return undefined
  return queryClient.invalidateQueries({ queryKey: ['stats'] })
}

/** Defaults live on the client (not the hooks) so marks restored after a reload can resume. */
export function registerCheckInDefaults(queryClient: QueryClient): void {
  queryClient.setMutationDefaults(CHECK_IN_KEY, {
    mutationFn: (vars: CheckInVars) => send(vars),
    scope: { id: 'checkIn' },
    retry: (failureCount, error) => {
      if (error instanceof AuthDiscardedError) return false
      // Network errors (offline, server unreachable) retry without limit.
      if (!(error instanceof ApiError)) return true
      return error.status >= 500 && failureCount < MAX_SERVER_ERROR_RETRIES
    },
    onMutate: async (vars: CheckInVars) => {
      await queryClient.cancelQueries({ queryKey: ['stats', 'week'] })
      queryClient.setQueriesData<WeekView>({ queryKey: ['stats', 'week'] }, (week) => week && patchWeek(week, vars))
    },
    onSuccess: () => checkInSynced(queryClient),
    onError: (error, vars: CheckInVars) => {
      // Rejected, or the server kept failing: drop the mark and show the server's truth.
      if (error instanceof ApiError) {
        showSyncToast(`Couldn’t sync ${habitName(queryClient, vars.habitId)}. Refreshed.`)
        return queryClient.invalidateQueries({ queryKey: ['stats'] })
      }
      return checkInSynced(queryClient)
    },
  })
}

export function isCheckIn(mutation: Mutation): boolean {
  return mutation.options.mutationKey?.[0] === CHECK_IN_KEY[0]
}

/** Restored marks may be paused (offline) or were waiting for sign-in; continue them all, in scope order. */
export async function resumeCheckIns(queryClient: QueryClient): Promise<void> {
  const pending = queryClient.getMutationCache().findAll({ mutationKey: CHECK_IN_KEY, status: 'pending' })
  await Promise.all(pending.map((mutation) => mutation.continue().catch(() => undefined)))
}

/** For the persist provider's onSuccess, which it awaits before it stops restoring: resume in the background. */
export function resumeCheckInsOnRestore(queryClient: QueryClient): void {
  void resumeCheckIns(queryClient)
}

/** Removes the marks before rejecting the gate, so none queued behind it can run under a different user. */
export function discardCheckIns(queryClient: QueryClient): void {
  const cache = queryClient.getMutationCache()
  for (const mutation of cache.findAll({ mutationKey: CHECK_IN_KEY })) cache.remove(mutation)
  authDiscarded()
}
