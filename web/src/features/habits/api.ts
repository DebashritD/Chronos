import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { Habit, HabitStatus, HabitUpdate, NewHabit } from '../../api/types'
import { withProfile } from '../../lib/activeProfile'
import { useProfileId } from '../profile/useProfile'

export type HabitAction = 'pause' | 'resume' | 'archive' | 'unarchive'

export function useHabits(status?: HabitStatus) {
  const profile = useProfileId()
  return useQuery({
    queryKey: ['habits', profile ?? 0, status ?? 'current'],
    queryFn: () => api.get<Habit[]>('/api/habits', { status, profile }),
  })
}

/** Habit changes affect every stats view, so both caches are refreshed. */
function useInvalidateHabits() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['habits'] }),
      queryClient.invalidateQueries({ queryKey: ['stats'] }),
    ])
}

export function useCreateHabit() {
  const invalidate = useInvalidateHabits()
  const profile = useProfileId()
  return useMutation({ mutationFn: (body: NewHabit) => api.post<Habit>(withProfile('/api/habits', profile), body), onSuccess: invalidate })
}

export function useUpdateHabit() {
  const invalidate = useInvalidateHabits()
  return useMutation({
    mutationFn: ({ id, ...body }: HabitUpdate & { id: number }) => api.put<Habit>(`/api/habits/${id}`, body),
    onSuccess: invalidate,
  })
}

/** Archives the habit and starts a copy today on the new schedule that keeps its run. */
export function useRescheduleHabit() {
  const invalidate = useInvalidateHabits()
  return useMutation({
    mutationFn: ({ id, frequency, intervalDays }: Pick<NewHabit, 'frequency' | 'intervalDays'> & { id: number }) =>
      api.post<Habit>(`/api/habits/${id}/reschedule`, { frequency, intervalDays }),
    onSuccess: invalidate,
  })
}

/** Only archived habits; their history goes with them. */
export function useDeleteHabit() {
  const invalidate = useInvalidateHabits()
  return useMutation({ mutationFn: (id: number) => api.del(`/api/habits/${id}`), onSuccess: invalidate })
}

export function useHabitAction() {
  const invalidate = useInvalidateHabits()
  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: HabitAction }) => api.post<Habit>(`/api/habits/${id}/${action}`),
    onSuccess: invalidate,
  })
}

export type MoveDirection = 'UP' | 'DOWN'

/** The list with habit {@code id} swapped with its neighbour; unchanged at either end. */
export function swapHabit(list: Habit[], id: number, direction: MoveDirection): Habit[] {
  const from = list.findIndex((h) => h.id === id)
  const to = from + (direction === 'UP' ? -1 : 1)
  if (from < 0 || to < 0 || to >= list.length) return list
  const next = [...list]
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}

/** Moves a current habit one place; the list swaps at once, and taps go to the server one at a time. */
export function useMoveHabit() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateHabits()
  const profile = useProfileId()
  const key = ['habits', profile ?? 0, 'current']
  return useMutation({
    mutationFn: ({ id, direction }: { id: number; direction: MoveDirection }) =>
      api.post<void>(`/api/habits/${id}/move`, { direction }),
    scope: { id: 'habit-order' },
    onMutate: async ({ id, direction }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Habit[]>(key)
      if (previous) queryClient.setQueryData(key, swapHabit(previous, id, direction))
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
    },
    onSettled: invalidate,
  })
}
