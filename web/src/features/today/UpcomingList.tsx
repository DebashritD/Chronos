import type { Habit } from '../../api/types'
import { startText } from '../habits/upcoming'

/** Habits whose first period is still ahead: name and when it starts. Nothing to mark yet, so rows aren't buttons. */
export function UpcomingList({ habits, today }: { habits: Habit[]; today: string }) {
  if (habits.length === 0) return null
  return (
    <section aria-labelledby="starting-soon">
      <h2 id="starting-soon" className="mt-6 mb-2.5 text-[11px] font-semibold tracking-[0.22em] text-muted uppercase">Starting soon</h2>
      <ul>
        {habits.map((habit) => (
          <li key={habit.id} className="flex items-baseline justify-between gap-4 border-b border-rule py-2.5 last:border-b-0">
            <span className="min-w-0 font-display text-[17px] leading-tight break-words text-ink">{habit.name}</span>
            <span className="flex-none font-mono text-[12px] text-muted">{startText(habit.startDate, today)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
