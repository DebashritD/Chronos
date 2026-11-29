import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { Task } from '../../api/types'
import { useProfileId } from '../profile/useProfile'

export const TASKS_KEY = ['tasks'] as const

export const tasksKey = (profileId: number | undefined) => [...TASKS_KEY, profileId ?? 0] as const

export function useTasks() {
  const profile = useProfileId()
  return useQuery({ queryKey: tasksKey(profile), queryFn: () => api.get<Task[]>('/api/tasks', { profile }) })
}

/** Under the profile's tasks key, so the sync refetch and a queued delete reach it too. */
export const doneKey = (profileId: number | undefined) => [...tasksKey(profileId), 'done'] as const

export function useDoneTasks() {
  const profile = useProfileId()
  return useQuery({ queryKey: doneKey(profile), queryFn: () => api.get<Task[]>('/api/tasks/done', { profile }) })
}
