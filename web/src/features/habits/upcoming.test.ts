import { describe, expect, it } from 'vitest'
import type { Habit } from '../../api/types'
import { isUpcoming, sinceText, startText, upcomingHabits } from './upcoming'

const habit = (id: number, over: Partial<Habit>): Habit => ({ id, name: `H${id}`, minText: 'a', targetText: 'b',
  frequency: 'DAILY', startDate: '2026-11-01', status: 'ACTIVE', yellowCap: true, ...over })

describe('upcoming', () => {
  it('is upcoming only while active and before the first period', () => {
    expect(isUpcoming(habit(1, { startDate: '2026-11-19' }), '2026-11-18')).toBe(true)
    expect(isUpcoming(habit(1, { startDate: '2026-11-18' }), '2026-11-18')).toBe(false)
    expect(isUpcoming(habit(1, { startDate: '2026-11-19', status: 'PAUSED' }), '2026-11-18')).toBe(false)
    // Weekly: the first period is the Monday of the start week, so Fri 20 Nov's week has begun on Wed 18 Nov.
    expect(isUpcoming(habit(1, { frequency: 'WEEKLY', startDate: '2026-11-20' }), '2026-11-18')).toBe(false)
  })

  it('lists upcoming habits soonest first', () => {
    const list = [habit(1, { startDate: '2026-11-25' }), habit(2, {}), habit(3, { startDate: '2026-11-19' })]
    expect(upcomingHabits(list, '2026-11-18').map((h) => h.id)).toEqual([3, 1])
    expect(upcomingHabits(undefined, '2026-11-18')).toEqual([])
  })

  it('words the start', () => {
    expect(startText('2026-11-19', '2026-11-18')).toBe('tomorrow')
    expect(startText('2026-11-23', '2026-11-18')).toBe('Mon 23 Nov')
    expect(sinceText(habit(1, { startDate: '2026-11-23' }), '2026-11-18')).toBe('starts Mon 23 Nov')
    expect(sinceText(habit(1, {}), '2026-11-18')).toBe('since 1 Nov')
  })
})
