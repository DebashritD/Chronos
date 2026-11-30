import { isColor } from '../../lib/cells'
import { useNow } from '../../lib/useNow'
import { browserTimezone, useSession } from '../auth/session'
import { useHabits } from '../habits/api'
import { useWeek } from '../stats/api'
import { useTasks } from '../tasks/api'
import { openTodayCount, useTaskToday } from '../tasks/taskDates'
import { localTodayWeek } from '../today/localTodayWeek'
import { todayItems } from '../today/todayItems'

/** What's left today in the active profile: habit periods not yet marked and open tasks. Null while loading. */
export function useTodayLeft(): { habits: number; tasks: number } | null {
  const week = useWeek()
  const habitList = useHabits()
  const { me } = useSession()
  const now = useNow()
  const tasks = useTasks()
  const today = useTaskToday()
  if (!week.data || !tasks.data) return null
  const items = todayItems(localTodayWeek(week.data, habitList.data, me?.timezone ?? browserTimezone(), now))
  return { habits: items.filter((item) => !isColor(item.cell.state)).length, tasks: openTodayCount(tasks.data, today) }
}
