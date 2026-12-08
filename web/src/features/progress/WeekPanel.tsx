import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { WeekCell, WeekHabit } from '../../api/types'
import { addDays, formatWeekRange } from '../../lib/dates'
import { EmptyState } from '../../app/EmptyState'
import { inkButton, iconButton, pageTitle, textButton } from '../../lib/ui'
import { useNow } from '../../lib/useNow'
import { atYellowLimit } from '../../lib/yellowLimit'
import { CellPicker } from '../checkin/CellPicker'
import { useStreaks, useWeek } from '../stats/api'
import { DistributionBar } from '../stats/DistributionBar'
import { StreakList } from '../stats/StreakList'
import { WeekTiles } from './WeekTiles'
import { localWeek, useToday } from '../stats/localToday'
import { PageLoading } from '../../app/PageLoading'

export function WeekPanel({ toggle }: { toggle: ReactNode }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const start = searchParams.get('start') ?? undefined
  const { data: saved, isPending, isError, fetchStatus } = useWeek(start)
  const today = useToday()
  const streaks = useStreaks()
  const now = useNow()
  const [picked, setPicked] = useState<{ habit: WeekHabit; cell: WeekCell } | null>(null)

  // Offline and never loaded: the query is paused, not failing.
  if (isPending) {
    return <>{toggle}<PageLoading offline={fetchStatus === 'paused' ? 'Connect to load this week.' : undefined} /></>
  }
  if (isError) return <>{toggle}<p role="alert" className="mt-4 text-cell-red">Couldn't load this week.</p></>

  // Offline after midnight the saved week still carries yesterday; move it on to the device's today.
  const data = start ? (today > saved.today ? { ...saved, today } : saved) : localWeek(saved, today)
  const goTo = (weekStart: string) => setSearchParams({ start: weekStart })
  const pickedStreak = picked ? streaks.data?.find((streak) => streak.habitId === picked.habit.id) : undefined

  const current = !start
  // "No red" is only a claim once something was actually due, today or earlier.
  const hasDue = data.habits.some((habit) => habit.cells.some((cell) => cell.periodStart !== null && cell.periodStart <= data.today && cell.state !== 'NOT_DUE'))
  const noRed = hasDue && data.habits.every((habit) => habit.cells.every((cell) => cell.state !== 'RED'))
  const headline = noRed ? `No red ${current ? 'this' : 'that'} week` : current ? 'This week' : 'That week'

  return (
    <div>
      <p className={`${pageTitle} mt-1`}>{headline}</p>
      {toggle}
      <div className="mt-3 mb-1 flex items-center gap-1">
        <button type="button" aria-label="Previous week" className={iconButton} onClick={() => goTo(addDays(data.start, -7))}>
          <ChevronLeft size={20} strokeWidth={1.5} aria-hidden="true" className="text-muted" />
        </button>
        <h2 className="min-w-0 flex-1 text-center font-display text-[22px] text-ink">{formatWeekRange(data.start)}</h2>
        <button type="button" aria-label="Next week" className={iconButton} onClick={() => goTo(addDays(data.start, 7))}>
          <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" className="text-muted" />
        </button>
      </div>
      {start && <button type="button" className={`${textButton} mb-2`} onClick={() => setSearchParams({})}>This week</button>}
      {data.habits.length === 0 ? (
        <EmptyState title="Your progress shows up here"
          action={<Link to="/habits" className={inkButton}>Create your first habit</Link>}>
          Mark your habits each day and this week fills up with targets, minimums and misses.
        </EmptyState>
      ) : (
        <WeekTiles start={data.start} today={data.today} habits={data.habits}
          onPick={(habit, cell) => setPicked({ habit, cell })} />
      )}
      <DistributionBar title={start ? 'Distribution' : 'This week'} caption={`${data.distribution.total} due${start ? '' : ' so far'}`}
        distribution={data.distribution} />
      <StreakList />
      {picked && <CellPicker habit={picked.habit} cell={picked.cell}
        streak={pickedStreak?.current}
        yellowLimit={atYellowLimit(pickedStreak) ? pickedStreak.yellowLimit : undefined} now={now} onClose={() => setPicked(null)} />}
    </div>
  )
}

export default WeekPanel
