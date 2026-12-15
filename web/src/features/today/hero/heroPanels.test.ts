import { describe, expect, it } from 'vitest'
import type { CellState, Frequency, Streak, Task, WeekCell } from '../../../api/types'
import type { Summary } from '../todaySummary'
import type { TodayItem } from '../todayItems'
import { comebackPanel, streakPanel, tasksPanel, todayPanel } from './heroPanels'

const TODAY = '2026-11-18'

function cell(date: string, state: CellState): WeekCell {
  return { date, periodStart: date, state, editable: true, note: null, closesAt: `${date}T18:30:00Z` }
}

function item(id: number, name: string, state: CellState = 'PENDING', frequency: Frequency = 'DAILY', past: CellState[] = []): TodayItem {
  const cells = [...past.map((s, i) => cell(`2026-11-${String(18 - past.length + i).padStart(2, '0')}`, s)), cell(TODAY, state)]
  return {
    habit: { id, name, minText: 'min', targetText: 'target', frequency, intervalDays: null, status: 'ACTIVE', current: null, cells },
    cell: cell(TODAY, state),
  }
}

function streaks(...list: Partial<Streak>[]) {
  const all = list.map((s) => ({ habitId: 0, name: '', current: 0, best: 0, yellowRun: 0, yellowLimit: null, ...s }))
  return (habitId: number) => all.find((s) => s.habitId === habitId)
}

const noShown = () => undefined

describe('comebackPanel', () => {
  it('picks the open broken streak with the highest best, with its closed cells', () => {
    const items = [item(1, 'Read', 'PENDING', 'DAILY', ['GREEN', 'RED']), item(2, 'Walk', 'PENDING', 'DAILY', ['GREY', 'GREEN', 'YELLOW', 'GREEN', 'RED', 'RED'])]
    const panel = comebackPanel(items, streaks({ habitId: 1, best: 5 }, { habitId: 2, best: 21 }))
    expect(panel).toMatchObject({ habitId: 2, headline: 'Start Walk again', line: 'Best was 21 days. Mark it to restart.', unit: 'DAY' })
    expect(panel?.dots).toEqual(['GREEN', 'YELLOW', 'GREEN', 'RED', 'RED'])
  })

  it('skips habits marked today, still on a streak, or that never reached 3', () => {
    const s = streaks({ habitId: 1, best: 9 }, { habitId: 2, current: 4, best: 9 }, { habitId: 3, best: 2 })
    expect(comebackPanel([item(1, 'Read', 'GREEN'), item(2, 'Walk'), item(3, 'Yoga')], s)).toBeNull()
  })

  it('speaks in weeks and runs for other frequencies', () => {
    expect(comebackPanel([item(1, 'Piano', 'PENDING', 'WEEKLY')], streaks({ habitId: 1, best: 6 })))
      .toMatchObject({ line: 'Best was 6 weeks. Mark it to restart.', unit: 'WEEK' })
    expect(comebackPanel([item(1, 'Run', 'PENDING', 'EVERY_N_DAYS')], streaks({ habitId: 1, best: 4 })))
      .toMatchObject({ line: 'Best was 4 in a row. Mark it to restart.', unit: 'TIME' })
  })
})

describe('streakPanel', () => {
  it('names the biggest seal a mark today would earn', () => {
    const items = [item(1, 'Read'), item(2, 'Walk'), item(3, 'Yoga')]
    const panel = streakPanel(items, streaks({ habitId: 1, current: 2 }, { habitId: 2, current: 14 }, { habitId: 3, current: 20 }), noShown)
    expect(panel).toEqual({ kind: 'streak', headline: 'Walk: 15 seal today', line: '14 days unbroken. Minimum counts.', track: 14, seal: 15 })
  })

  it('says only the target keeps it at the yellow limit', () => {
    const panel = streakPanel([item(1, 'Read')], streaks({ habitId: 1, current: 6, yellowRun: 2, yellowLimit: 2 }), noShown)
    expect(panel?.line).toBe('6 days unbroken. Target keeps it.')
  })

  it('otherwise pushes the longest open streak toward its next seal', () => {
    const items = [item(1, 'Read'), item(2, 'Piano', 'PENDING', 'WEEKLY'), item(3, 'Walk', 'GREEN')]
    const panel = streakPanel(items, streaks({ habitId: 1, current: 4 }, { habitId: 2, current: 9 }, { habitId: 3, current: 40 }), noShown)
    expect(panel).toEqual({ kind: 'streak', headline: 'Keep Piano going', line: '9 weeks unbroken. 6 to its 15 seal.', track: 9, seal: 15 })
  })

  it('leaves out the comeback habit', () => {
    const panel = streakPanel([item(1, 'Read'), item(2, 'Walk')], streaks({ habitId: 1, current: 0, best: 9 }), noShown, 1)
    expect(panel?.line).toBe('Start Walk today.')
  })

  it('says every streak is safe once all are marked, using the shown streak', () => {
    const items = [item(1, 'Read', 'GREEN'), item(2, 'Walk', 'YELLOW')]
    const shown = (i: TodayItem) => (i.habit.id === 1 ? 17 : 2)
    expect(streakPanel(items, streaks(), shown))
      .toEqual({ kind: 'streak', headline: 'Every streak safe today', line: 'Longest: Read, 17 days unbroken.', track: 17, seal: 15 })
  })

  it('promises a first seal with no streaks, and is hidden when all are marked without one', () => {
    expect(streakPanel([item(1, 'Read')], streaks(), noShown)).toMatchObject({ headline: '3 days earns a seal', line: 'Start Read today.', seal: 3 })
    expect(streakPanel([item(1, 'Read', 'RED')], streaks(), () => 0)).toBeNull()
  })
})

describe('todayPanel', () => {
  it('counts the marks, or is hidden with nothing due', () => {
    const summary = { headline: 'Good start' } as Summary
    expect(todayPanel([item(1, 'A', 'GREEN'), item(2, 'B', 'YELLOW'), item(3, 'C', 'RED'), item(4, 'D')], summary))
      .toEqual({ kind: 'today', summary, green: 1, yellow: 1, red: 1, total: 4 })
    expect(todayPanel([], summary)).toBeNull()
  })
})

describe('tasksPanel', () => {
  const task = (id: string, text: string, scheduledOn: string | null, doneOn: string | null = null): Task =>
    ({ id, text, scheduledOn, doneOn, createdAt: `2026-11-10T0${id.length}:00:00Z` })

  it('counts open tasks and names the one that has waited longest', () => {
    const tasks = [task('a', 'Call bank', '2026-11-14'), task('b', 'Post card', '2026-11-17'), task('c', 'Buy milk', TODAY, TODAY)]
    expect(tasksPanel(tasks, TODAY)).toEqual({ kind: 'tasks', headline: '2 left today', line: 'Call bank has waited 4 days', done: 1, total: 3 })
    expect(tasksPanel([task('b', 'Post card', '2026-11-17')], TODAY)?.line).toBe('Post card has waited 1 day')
  })

  it('names the next task when none was carried over', () => {
    expect(tasksPanel([task('a', 'Call bank', TODAY)], TODAY)).toMatchObject({ headline: '1 left today', line: 'Next: Call bank' })
  })

  it('celebrates when all are done, and is hidden with nothing today', () => {
    expect(tasksPanel([task('a', 'Call bank', TODAY, TODAY), task('bb', 'Gym bag', TODAY, TODAY)], TODAY))
      .toMatchObject({ headline: 'All 2 done', line: 'Nothing left on the list.', done: 2, total: 2 })
    expect(tasksPanel([task('a', 'Someday', null)], TODAY)).toBeNull()
    expect(tasksPanel(undefined, TODAY)).toBeNull()
  })
})
