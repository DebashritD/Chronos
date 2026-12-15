import type { CellState, Frequency, Streak, Task } from '../../../api/types'
import { atYellowLimit } from '../../../lib/yellowLimit'
import { splitTasks } from '../../tasks/taskDates'
import { lastMilestone, milestoneFor, nextMilestone } from '../milestone'
import { streakText } from '../streakText'
import type { Summary } from '../todaySummary'
import type { TodayItem } from '../todayItems'

export interface ComebackPanel {
  kind: 'comeback'
  habitId: number
  headline: string
  line: string
  /** The habit's last closed cells this week, oldest first (at most 5). */
  dots: CellState[]
  unit: 'DAY' | 'WEEK' | 'TIME'
}

export interface StreakPanel {
  kind: 'streak'
  headline: string
  line: string
  /** The streak the track measures. */
  track: number
  /** The number on the seal. */
  seal: number
}

export interface TodayPanel {
  kind: 'today'
  summary: Summary
  green: number
  yellow: number
  red: number
  total: number
}

export interface TasksPanel {
  kind: 'tasks'
  headline: string
  line: string
  done: number
  total: number
}

export type HeroPanel = ComebackPanel | StreakPanel | TodayPanel | TasksPanel
export type Kind = HeroPanel['kind']

export const KICKERS: Record<Kind, string> = { comeback: 'Comeback', streak: 'Streak', today: 'Today', tasks: 'Tasks' }

type StreakOf = (habitId: number) => Streak | undefined
type Candidate = { item: TodayItem; streak: Streak | undefined; s: number }

const CLOSED: CellState[] = ['GREEN', 'YELLOW', 'RED', 'GREY']
const isOpen = (item: TodayItem) => item.cell.state === 'PENDING'

function bestWords(frequency: Frequency, n: number): string {
  if (frequency === 'EVERY_N_DAYS') return `${n} in a row`
  const unit = frequency === 'DAILY' ? 'day' : 'week'
  return `${n} ${unit}${n === 1 ? '' : 's'}`
}

function streakWords(frequency: Frequency, n: number): string {
  const { count, rest } = streakText(frequency, n)
  return count === null ? rest : `${count} ${rest}`
}

/** An open habit whose streak broke after reaching 3 or more; the highest best wins. */
export function comebackPanel(items: TodayItem[], streakOf: StreakOf): ComebackPanel | null {
  let pick: { item: TodayItem; best: number } | null = null
  for (const item of items) {
    const s = streakOf(item.habit.id)
    if (!isOpen(item) || !s || s.current !== 0 || s.best < 3) continue
    if (!pick || s.best > pick.best) pick = { item, best: s.best }
  }
  if (!pick) return null
  const { habit, cell } = pick.item
  const start = cell.periodStart ?? cell.date
  const dots = habit.cells.filter((c) => c.date < start && CLOSED.includes(c.state)).map((c) => c.state).slice(-5)
  return {
    kind: 'comeback',
    habitId: habit.id,
    headline: `Start ${habit.name} again`,
    line: `Best was ${bestWords(habit.frequency, pick.best)}. Mark it to restart.`,
    dots,
    unit: habit.frequency === 'DAILY' ? 'DAY' : habit.frequency === 'WEEKLY' ? 'WEEK' : 'TIME',
  }
}

/**
 * What to say about streaks; the first matching rule wins (see the Today hero spec). `shown` is a habit's streak
 * including today's prediction once it's marked.
 */
export function streakPanel(items: TodayItem[], streakOf: StreakOf, shown: (item: TodayItem) => number | undefined,
  excludeHabitId: number | null = null): StreakPanel | null {
  const candidates: Candidate[] = items.filter((item) => isOpen(item) && item.habit.id !== excludeHabitId)
    .map((item) => {
      const streak = streakOf(item.habit.id)
      return { item, streak, s: streak?.current ?? 0 }
    })

  const tier = (c: Candidate) => milestoneFor(c.s + 1) ?? 0
  const sealing = candidates.filter((c) => tier(c) > 0)
    .reduce<Candidate | null>((best, next) =>
      !best || tier(next) > tier(best) || (tier(next) === tier(best) && next.s > best.s) ? next : best, null)
  if (sealing) {
    const { item, streak, s } = sealing
    return {
      kind: 'streak',
      headline: `${item.habit.name}: ${s + 1} seal today`,
      line: `${streakWords(item.habit.frequency, s)}. ${atYellowLimit(streak) ? 'Target keeps it.' : 'Minimum counts.'}`,
      track: s,
      seal: s + 1,
    }
  }

  const going = candidates.filter((c) => c.s >= 1)
    .reduce<Candidate | null>((best, next) => (best && best.s >= next.s ? best : next), null)
  if (going) {
    const { item, s } = going
    const next = nextMilestone(s)
    return {
      kind: 'streak',
      headline: `Keep ${item.habit.name} going`,
      line: `${streakWords(item.habit.frequency, s)}. ${next - s} to its ${next} seal.`,
      track: s,
      seal: next,
    }
  }

  if (items.length > 0 && !items.some(isOpen)) {
    const longest = items.map((item) => ({ item, s: shown(item) ?? 0 }))
      .reduce<{ item: TodayItem; s: number } | null>((best, next) => (best && best.s >= next.s ? best : next), null)
    if (!longest || longest.s < 1) return null
    return {
      kind: 'streak',
      headline: 'Every streak safe today',
      line: `Longest: ${longest.item.habit.name}, ${streakWords(longest.item.habit.frequency, longest.s)}.`,
      track: longest.s,
      seal: longest.s < 3 ? longest.s : lastMilestone(longest.s),
    }
  }

  if (candidates.length > 0) {
    return { kind: 'streak', headline: '3 days earns a seal', line: `Start ${candidates[0].item.habit.name} today.`, track: 0, seal: 3 }
  }
  return null
}

export function todayPanel(items: TodayItem[], summary: Summary): TodayPanel | null {
  if (items.length === 0) return null
  const count = (state: CellState) => items.filter(({ cell }) => cell.state === state).length
  return { kind: 'today', summary, green: count('GREEN'), yellow: count('YELLOW'), red: count('RED'), total: items.length }
}

const DAY_MS = 86_400_000
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)

/** Today's tasks: how many are left, and the one that has waited longest. */
export function tasksPanel(tasks: Task[] | undefined, today: string): TasksPanel | null {
  if (!tasks) return null
  const { open, done } = splitTasks(tasks, today)
  const total = open.length + done.length
  if (total === 0) return null
  const carried = open.filter((t) => t.scheduledOn !== null && t.scheduledOn < today)
    .reduce<Task | null>((oldest, t) => (oldest && (oldest.scheduledOn ?? '') <= (t.scheduledOn ?? '') ? oldest : t), null)
  let line: string
  if (carried) {
    const n = daysBetween(carried.scheduledOn ?? today, today)
    line = `${carried.text} has waited ${n} ${n === 1 ? 'day' : 'days'}`
  } else if (open.length > 0) {
    line = `Next: ${open[0].text}`
  } else {
    line = 'Nothing left on the list.'
  }
  return {
    kind: 'tasks',
    headline: open.length > 0 ? `${open.length} left today` : `All ${done.length} done`,
    line,
    done: done.length,
    total,
  }
}
