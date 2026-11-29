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
