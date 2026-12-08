import type { MonthView, WeekView } from '../../api/types'
import { addDays, addMonths, weekdayIndex } from '../../lib/dates'
import { useNow } from '../../lib/useNow'
import { todayIn } from '../../lib/zonedTime'
import { browserTimezone, useSession } from '../auth/session'

const NONE = { green: 0, yellow: 0, red: 0, grey: 0, total: 0 }

/** Today's date on the device, in the user's timezone; moves on at midnight while the app is open. */
export function useToday(): string {
  const { me } = useSession()
  return todayIn(me?.timezone ?? browserTimezone(), useNow())
}

/**
 * A saved current week moved on to the device's `today` (offline after midnight). In a new week, the dates move to
 * that week and every habit's cells stay empty until it syncs. Same day or earlier: the saved week as is.
 */
export function localWeek(week: WeekView, today: string): WeekView {
  if (today <= week.today) return week
  const start = addDays(today, -weekdayIndex(today))
  if (start === week.start) return { ...week, today }
  return { ...week, start, today, distribution: NONE, habits: week.habits.map((habit) => ({ ...habit, cells: [] })) }
}

/** A saved current month moved on to the device's month: every day unmarked and still to come. */
export function localMonth(month: MonthView, today: string): MonthView {
  const current = today.slice(0, 7)
  if (current <= month.month) return month
  const days: string[] = []
  for (let day = `${current}-01`; day < `${addMonths(current, 1)}-01`; day = addDays(day, 1)) days.push(day)
  return {
    month: current,
    overview: days.map((date) => ({ date, score: null })),
    habits: month.habits.map((habit) => ({ ...habit, cells: days.map((date) => ({ date, state: 'PENDING' as const })) })),
    distribution: NONE,
  }
}
