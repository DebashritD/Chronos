import type { Task } from '../../api/types'
import { useNow } from '../../lib/useNow'
import { browserTimezone, useSession } from '../auth/session'
import { useHabits } from '../habits/api'
import { useWeek } from '../stats/api'
import { useTasks } from '../tasks/api'
import { useTaskToday } from '../tasks/taskDates'
import { localTodayWeek } from '../today/localTodayWeek'
import { todayItems, type TodayItem } from '../today/todayItems'
import type { VoiceHabit, VoiceTask } from './parse'

export interface VoiceTargets {
  /** Today's markable habit periods. */
  items: TodayItem[]
  habits: VoiceHabit[]
  /** Open tasks, whatever day they're on. */
  tasks: VoiceTask[]
  allTasks: Task[]
  today: string
}

/** What a spoken sentence can match: today's habit periods (as Today shows them) and every open task. */
export function useVoiceTargets(): VoiceTargets {
  const week = useWeek()
  const habitList = useHabits()
  const { me } = useSession()
  const now = useNow()
  const taskList = useTasks()
  const today = useTaskToday()
  const items = week.data ? todayItems(localTodayWeek(week.data, habitList.data, me?.timezone ?? browserTimezone(), now)) : []
  const allTasks = taskList.data ?? []
  return {
    items,
    habits: items.map(({ habit }) => ({ id: habit.id, name: habit.name })),
    tasks: allTasks.filter((t) => t.doneOn === null).map((t) => ({ id: t.id, text: t.text })),
    allTasks,
    today,
  }
}
