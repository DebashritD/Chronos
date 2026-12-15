import { ProfileSwitch } from '../profile/ProfileSwitch'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { dayOfMonth, formatLongDay, formatMonth, formatWeekday } from '../../lib/dates'
import { atYellowLimit } from '../../lib/yellowLimit'
import { useNow } from '../../lib/useNow'
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../../lib/useMediaQuery'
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
import { useTaskToday } from '../tasks/taskDates'
import { StreakList } from '../stats/StreakList'
import { HabitCard } from './HabitCard'
import { PEEL_MS, PLAIN_HOLD, SEAL_HOLD } from './milestone'
import { TearSlips, type Slip, type TodayMark } from './TearSlips'
import { localTodayWeek } from './localTodayWeek'
import { SpeakButton } from '../voice/SpeakButton'
import { todayItems, type TodayItem } from './todayItems'
import { UpcomingList } from './UpcomingList'
import { TodayHero } from './hero/TodayHero'
import { comebackPanel, streakPanel, tasksPanel, todayPanel, type HeroPanel } from './hero/heroPanels'
import { shownStreak } from './predictedStreak'
import { todaySummary } from './todaySummary'
import { PageLoading } from '../../app/PageLoading'

/** Home: today's habits from the current week view, plus (desktop) the week grid and streaks. */
export function TodayPage() {
  const week = useWeek()
  const streaks = useStreaks()
  const habits = useHabits()
  const { me } = useSession()
  const now = useNow()
  const tasks = useTasks()
  const taskToday = useTaskToday()
  const [picked, setPicked] = useState<TodayItem | null>(null)
  const queryClient = useQueryClient()
  const invalidatedAt = useRef<number | null>(null)
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY)
  const [slips, setSlips] = useState<Slip[]>([])
  const [announcement, setAnnouncement] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  // Row tops just before a Today tap, so the rows can slide (FLIP) once the list reorders.
  const flipFrom = useRef<Map<string, number> | null>(null)
  const nextSlipId = useRef(0)

  useLayoutEffect(() => {
    const from = flipFrom.current
    const list = listRef.current
    if (!from || !list) return
    const moved = [...list.querySelectorAll<HTMLElement>('[data-flip]')].flatMap((el) => {
      const was = from.get(el.dataset.flip ?? '')
      const dy = was === undefined ? 0 : was - el.getBoundingClientRect().top
      return dy ? [{ el, dy }] : []
    })
    // The tap's own render only adds the slip; wait for the render that reorders the rows.
    if (moved.length === 0) return
    flipFrom.current = null
    for (const { el, dy } of moved) {
      el.animate?.([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' })
    }
  })

  function onMarked(mark: TodayMark): void {
    if (mark.milestone !== null && mark.streakLine) setAnnouncement(`${mark.name}, ${mark.streakLine}.`)
    const list = listRef.current
    if (reduced || !list) return
    const box = list.getBoundingClientRect()
    const from = new Map([...list.querySelectorAll<HTMLElement>('[data-flip]')].map((el) => [el.dataset.flip ?? '', el.getBoundingClientRect().top]))
    // The marked row itself appears in Done without sliding; its slip covers the old spot.
    from.delete(String(mark.habitId))
    flipFrom.current = from
    window.setTimeout(() => { if (flipFrom.current === from) flipFrom.current = null }, 1000)
    nextSlipId.current += 1
    const id = nextSlipId.current
    setSlips((all) => [...all, { ...mark, id, top: mark.rect.top - box.top, left: mark.rect.left - box.left, right: box.right - mark.rect.right }])
    const hold = mark.milestone ? SEAL_HOLD[mark.milestone] : PLAIN_HOLD
    // animationend can be missed (hidden tab); this is the backstop.
    window.setTimeout(() => dropSlip(id), hold + PEEL_MS + 300)
  }

  function dropSlip(id: number): void {
    setSlips((all) => all.filter((slip) => slip.id !== id))
  }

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
  const comeback = comebackPanel(items, streakFor)
  const shown = (item: TodayItem) => shownStreak(item.habit.id, item.cell.periodStart ?? item.cell.date, streakFor(item.habit.id)?.current, isDone(item))
  const panels = [comeback, streakPanel(items, streakFor, shown, comeback?.habitId ?? null), todayPanel(items, summary),
    tasksPanel(tasks.data, taskToday)].filter((panel): panel is HeroPanel => panel !== null)

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
      <div className="relative">
        <h1 className="sr-only">Today</h1>
        <p role="status" className="sr-only">{announcement}</p>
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
        <TodayHero panels={panels} />
        {allUpcoming ? null : data.habits.length === 0 ? (
          <EmptyState title="Start your first chain"
            action={<Link to="/habits" className={inkButton}>Create your first habit</Link>}>
            Add a habit with a minimum and a target. Even the minimum keeps the day off red.
          </EmptyState>
        ) : (
          <>
            <div ref={listRef} className="relative">
              <div className="flex flex-col *:last:border-b-0">
                {/* One flat keyed list, so a card that moves into Done keeps its state. */}
                {ordered.flatMap((item, i) => {
                  const s = streakFor(item.habit.id)
                  const habitCard = (
                    <HabitCard key={item.habit.id} habit={item.habit} cell={item.cell} streak={s?.current}
                      yellowLimit={atYellowLimit(s) ? s.yellowLimit : undefined} now={now} onOpen={() => setPicked(item)}
                      onMarked={onMarked} />
                  )
                  return i === firstDone
                    ? [<h2 key="done" data-flip="done" className="mt-6 mb-2.5 text-[11px] font-semibold tracking-[0.22em] text-muted uppercase">Done</h2>, habitCard]
                    : [habitCard]
                })}
              </div>
              <TearSlips slips={slips} onDone={dropSlip} />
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
