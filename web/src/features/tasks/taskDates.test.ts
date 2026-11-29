import { describe, expect, it } from 'vitest'
import type { Task } from '../../api/types'
import { carriedText, laterPosition, openTodayCount, positionAt, splitTasks, todayPosition } from './taskDates'

const t = (id: string, over: Partial<Task>): Task => ({ id, text: id, scheduledOn: '2026-11-18', doneOn: null, createdAt: `2026-11-18T0${id.length}:00:00Z`, ...over })

describe('taskDates', () => {
  it('splits open (oldest first), done today, and Later (newest first)', () => {
    const tasks = [
      t('a', {}), t('bb', { scheduledOn: '2026-11-15', createdAt: '2026-11-15T09:00:00Z' }), t('ccc', { doneOn: '2026-11-18' }),
      t('dddd', { doneOn: '2026-11-17' }), t('e', { scheduledOn: null, createdAt: '2026-11-10T00:00:00Z' }),
      t('f', { scheduledOn: null, createdAt: '2026-11-12T00:00:00Z' }), t('g', { scheduledOn: null, doneOn: '2026-11-18', createdAt: '2026-11-18T09:00:00Z' }),
    ]
    const { open, done, later } = splitTasks(tasks, '2026-11-18')
    expect(open.map((x) => x.id)).toEqual(['bb', 'a'])
    expect(done.map((x) => x.id)).toEqual(['ccc', 'g'])
    expect(later.map((x) => x.id)).toEqual(['f', 'e'])
  })

  it('names the carry-over age', () => {
    expect(carriedText('2026-11-18', '2026-11-18')).toBeNull()
    expect(carriedText('2026-11-17', '2026-11-18')).toBe('carried 1 day')
    expect(carriedText('2026-11-15', '2026-11-18')).toBe('carried 3 days')
  })

  it('counts open tasks on Today only', () => {
    expect(openTodayCount([t('a', {}), t('b', { scheduledOn: null }), t('c', { doneOn: '2026-11-18' })], '2026-11-18')).toBe(1)
    expect(openTodayCount(undefined, '2026-11-18')).toBe(0)
  })

  it('ranks by position, falling back to when the task was added', () => {
    const ms = (iso: string) => Date.parse(iso)
    const tasks = [
      t('a', { createdAt: '2026-11-18T01:00:00Z' }), t('b', { createdAt: '2026-11-18T02:00:00Z' }),
      t('c', { createdAt: '2026-11-18T03:00:00Z', position: ms('2026-11-18T00:30:00Z') }),
      t('x', { scheduledOn: null, createdAt: '2026-11-10T00:00:00Z' }), t('y', { scheduledOn: null, createdAt: '2026-11-12T00:00:00Z' }),
      t('z', { scheduledOn: null, createdAt: '2026-11-11T00:00:00Z', position: -ms('2026-11-13T00:00:00Z') }),
    ]
    const { open, later } = splitTasks(tasks, '2026-11-18')
    expect(open.map((x) => x.id)).toEqual(['c', 'a', 'b'])
    expect(later.map((x) => x.id)).toEqual(['z', 'y', 'x'])
  })

  it('places a moved task between its new neighbours', () => {
    const list = [t('a', { position: 10 }), t('b', { position: 20 }), t('c', { position: 40 })]
    expect(positionAt(list, 'c', 0)).toBe(9 - 999)
    expect(positionAt(list, 'a', 1)).toBe(30)
    expect(positionAt(list, 'a', 2)).toBe(1040)
    expect(positionAt(list, 'c', 1)).toBe(15)
    expect(positionAt([], 'a', 0)).toBe(0)
  })

  it('puts Do today at the bottom of Today and Later at the top of Later', () => {
    const tasks = [t('a', { position: 5 }), t('b', { position: 50 }), t('x', { scheduledOn: null, position: -7 })]
    expect(todayPosition(tasks, '2026-11-18')).toBe(1050)
    expect(laterPosition(tasks, '2026-11-18')).toBe(-1007)
  })
})
