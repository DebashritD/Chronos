import type { Habit } from '../../api/types'
import { addDays, formatDay, formatDayMonth } from '../../lib/dates'
import { periodContaining } from '../today/localTodayWeek'

/** An active habit whose first period hasn't begun (the server gives it no current period yet). */
export function isUpcoming(habit: Habit, today: string): boolean {
  return habit.status === 'ACTIVE' && periodContaining(habit, today) === null
}

export function upcomingHabits(habits: Habit[] | undefined, today: string): Habit[] {
  return (habits ?? []).filter((habit) => isUpcoming(habit, today)).sort((a, b) => a.startDate.localeCompare(b.startDate))
}

/** "tomorrow" or "Mon 21 Dec". */
export function startText(startDate: string, today: string): string {
  return startDate === addDays(today, 1) ? 'tomorrow' : formatDay(startDate)
}

/** The schedule line's date part: "starts Mon 21 Dec" while upcoming, else "since 21 Nov". */
export function sinceText(habit: Habit, today: string): string {
  return isUpcoming(habit, today) ? `starts ${formatDay(habit.startDate)}` : `since ${formatDayMonth(habit.startDate)}`
}
