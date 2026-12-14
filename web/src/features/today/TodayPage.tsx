import { ProfileSwitch } from '../profile/ProfileSwitch'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { dayOfMonth, formatLongDay, formatMonth, formatWeekday } from '../../lib/dates'
import { atYellowLimit } from '../../lib/yellowLimit'
import { useNow } from '../../lib/useNow'
import { EmptyState } from '../../app/EmptyState'
import { SyncStatus } from '../../app/SyncStatus'
import { inkButton, eyebrow } from '../../lib/ui'
import { browserTimezone, useSession } from '../auth/session'
import { CellPicker } from '../checkin/CellPicker'
import { useHabits } from '../habits/api'
import { upcomingHabits } from '../habits/upcoming'
import { WeekTiles } from '../progress/WeekTiles'
import { useStreaks, useWeek } from '../stats/api'
import { useTasks } from '../tasks/api'
import { openTodayCount, useTaskToday } from '../tasks/taskDates'
import { StreakList } from '../stats/StreakList'
import { HabitCard } from './HabitCard'
import { localTodayWeek } from './localTodayWeek'
import { SpeakButton } from '../voice/SpeakButton'
import { todayItems, type TodayItem } from './todayItems'
import { UpcomingList } from './UpcomingList'
import { TodaySummary } from './TodaySummaryView'
import { todaySummary } from './todaySummary'
import { PageLoading } from '../../app/PageLoading'

function TasksLine() {
  const tasks = useTasks()
  const count = openTodayCount(tasks.data, useTaskToday())
  if (count === 0) return null
  return (
    <Link to="/tasks" className="mt-3 flex min-h-11 items-center justify-between border-b border-rule-2 text-[15px] text-ink">
      <span><b className="font-semibold">{count} {count === 1 ? 'task' : 'tasks'}</b> left today</span>
      <span className="font-mono text-[13px] font-medium">Tasks →</span>
    </Link>
  )
}

/** Home: today's habits from the current week view, plus (desktop) the week grid and streaks. */
export function TodayPage() {
  const week = useWeek()
  const streaks = useStreaks()
  const habits = useHabits()
  const { me } = useSession()
  const now = useNow()
  const [picked, setPicked] = useState<TodayItem | null>(null)
  const queryClient = useQueryClient()
  const invalidatedAt = useRef<number | null>(null)

  const closesAt = week.data
    ? todayItems(week.data).reduce<number | null>((earliest, { cell }) => {
        const at = cell.closesAt ? Date.parse(cell.closesAt) : NaN
        return Number.isNaN(at) || (earliest !== null && earliest <= at) ? earliest : at
      }, null)
    : null

  // Once a displayed period has closed, refetch so cards move on to the new period instead of marking the old one.
  useEffect(() => {
    if (closesAt !== null && now.getTime() >= closesAt && invalidatedAt.current !== closesAt) {
      invalidatedAt.current = closesAt
      void queryClient.invalidateQueries({ queryKey: ['stats'] })
    }
  }, [closesAt, now, queryClient])

  if (week.isPending) {
    return (
      <div>
        <PageLoading className="" />
        <SyncStatus className="mt-1" />
      </div>
    )
  }
  if (week.isError) return <p role="alert" className="text-cell-red">Couldn't load today.</p>

  // After midnight with no fresh week (offline), today's periods are derived on the device.
  const data = localTodayWeek(week.data, habits.data, me?.timezone ?? browserTimezone(), now)
  const items = todayItems(data)
  const upcoming = upcomingHabits(habits.data, data.today)
  const allUpcoming = upcoming.length > 0 && upcoming.length === (habits.data ?? []).length
  const streakFor = (habitId: number) => streaks.data?.find((s) => s.habitId === habitId)
  const summary = todaySummary(items, now, (habitId) => streakFor(habitId)?.current)
  const pickedStreak = picked ? streakFor(picked.habit.id) : undefined
  const isDone = (item: TodayItem) => item.cell.state === 'GREEN' || item.cell.state === 'YELLOW'
  const ordered = [...items.filter((item) => !isDone(item)), ...items.filter(isDone)]
  const firstDone = ordered.findIndex(isDone)

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
      <div className="relative">
        <h1 className="sr-only">Today</h1>
        <p className="sr-only">{formatLongDay(data.today)}</p>
        {summary.countdown && <p className="sr-only">{summary.countdown.text}</p>}
        <header className="flex items-end justify-between gap-4">
          <div aria-hidden="true">
            <p className={eyebrow}>{formatWeekday(data.today)}</p>
            <p className="font-display text-[78px] leading-[0.85] font-bold tracking-[-0.04em] text-ink">{dayOfMonth(data.today)}</p>
          </div>
          <div className="flex flex-col items-end pb-2 text-right">
            <ProfileSwitch className="mb-1" />
            <p aria-hidden="true" className="text-[14px] text-muted">{formatMonth(data.today.slice(0, 7))}</p>
            {summary.countdown && (
              <p aria-hidden="true" className={`font-mono text-[15px] font-medium ${summary.countdown.urgent ? 'text-accent' : 'text-ink'}`}>
                {summary.countdown.text}
              </p>
            )}
          </div>
        </header>
        <SyncStatus />
        <TasksLine />
        {allUpcoming ? null : data.habits.length === 0 ? (
          <EmptyState title="Start your first chain"
            action={<Link to="/habits" className={inkButton}>Create your first habit</Link>}>
            Add a habit with a minimum and a target. Even the minimum keeps the day off red.
          </EmptyState>
        ) : (
          <>
            <TodaySummary summary={summary} />
            <div className="flex flex-col *:last:border-b-0">
              {/* One flat keyed list, so a card that moves into Done keeps its state. */}
              {ordered.flatMap((item, i) => {
                const s = streakFor(item.habit.id)
                const habitCard = (
                  <HabitCard key={item.habit.id} habit={item.habit} cell={item.cell} streak={s?.current}
                    yellowLimit={atYellowLimit(s) ? s.yellowLimit : undefined} now={now} onOpen={() => setPicked(item)} />
                )
                return i === firstDone
                  ? [<h2 key="done" className="mt-6 mb-2.5 text-[11px] font-semibold tracking-[0.22em] text-muted uppercase">Done</h2>, habitCard]
                  : [habitCard]
              })}
            </div>
          </>
        )}
        <UpcomingList habits={upcoming} today={data.today} />
        {data.habits.length > 0 && !allUpcoming && <SpeakButton />}
      </div>
      <aside aria-label="This week" className="hidden lg:flex lg:flex-col lg:gap-4 lg:border-l lg:border-rule-2 lg:pl-8">
        {data.habits.length > 0 && (
          <div>
            <h2 className={eyebrow}>This week</h2>
            <WeekTiles start={data.start} today={data.today} habits={data.habits}
              onPick={(habit, cell) => setPicked({ habit, cell })} />
          </div>
        )}
        <StreakList />
      </aside>
      {picked && <CellPicker habit={picked.habit} cell={picked.cell} streak={pickedStreak?.current}
        yellowLimit={atYellowLimit(pickedStreak) ? pickedStreak.yellowLimit : undefined} now={now} onClose={() => setPicked(null)} />}
    </div>
  )
}

export default TodayPage
