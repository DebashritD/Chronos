import { describe, expect, it } from 'vitest'
import type { MonthView, WeekView } from '../../api/types'
import { localMonth, localWeek } from './localToday'

const none = { green: 0, yellow: 0, red: 0, grey: 0, total: 0 }
const cell = { date: '2026-11-18', periodStart: '2026-11-18', state: 'GREEN' as const, editable: true, note: null, closesAt: null }
const week: WeekView = {
  start: '2026-11-16', today: '2026-11-18', distribution: { ...none, green: 1, total: 1 },
  habits: [{ id: 1, name: 'Read', minText: 'a', targetText: 'b', frequency: 'DAILY', intervalDays: null, status: 'ACTIVE', current: null, cells: [cell] }],
}
const month: MonthView = {
  month: '2026-11', overview: [{ date: '2026-11-18', score: 2 }], distribution: { ...none, green: 1, total: 1 },
  habits: [{ id: 1, name: 'Read', frequency: 'DAILY', cells: [{ date: '2026-11-18', state: 'GREEN' }] }],
}

describe('localWeek', () => {
  it('keeps the saved week on the same day', () => {
    expect(localWeek(week, '2026-11-18')).toBe(week)
  })

  it('moves today on within the same week', () => {
    expect(localWeek(week, '2026-11-22')).toEqual({ ...week, today: '2026-11-22' })
  })

  it('starts a new week with empty cells', () => {
    const view = localWeek(week, '2026-11-24')
    expect(view).toMatchObject({ start: '2026-11-23', today: '2026-11-24', distribution: none })
    expect(view.habits[0]).toMatchObject({ id: 1, cells: [] })
  })
})

describe('localMonth', () => {
  it('keeps the saved month while it is current', () => {
    expect(localMonth(month, '2026-11-30')).toBe(month)
  })

  it('builds the new month unmarked', () => {
    const view = localMonth(month, '2026-12-08')
    expect(view.month).toBe('2026-12')
    expect(view.distribution).toEqual(none)
    expect(view.overview).toHaveLength(31)
    expect(view.overview[0]).toEqual({ date: '2026-12-01', score: null })
    expect(view.habits[0].cells.every(({ state }) => state === 'PENDING')).toBe(true)
    expect(view.habits[0].cells.at(-1)?.date).toBe('2026-12-31')
  })
})
