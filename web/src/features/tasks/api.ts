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
