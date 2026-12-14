import { describe, expect, it } from 'vitest'
import { lastMilestone, milestoneFor, nextMilestone, predictStreak } from './milestone'

describe('milestones', () => {
  it('celebrates 3, 7, 15, 30 and every 30 after', () => {
    expect([2, 3, 4, 7, 15, 29, 30, 45, 60, 90].map(milestoneFor)).toEqual([null, 3, null, 7, 15, null, 30, null, 30, 30])
  })

  it('knows the milestone behind and ahead of a streak', () => {
    expect([0, 2, 3, 7, 14, 29, 30, 34, 60].map(lastMilestone)).toEqual([0, 0, 3, 7, 7, 15, 30, 30, 60])
    expect([0, 2, 3, 7, 14, 29, 30, 34, 60].map(nextMilestone)).toEqual([3, 3, 7, 15, 15, 30, 60, 60, 90])
  })
})

describe('predictStreak', () => {
  const base = { cellState: 'PENDING', color: 'GREEN', streak: 6, yellowResets: false, trusted: true } as const

  it('adds one for a Target or Minimum on an unmarked period', () => {
    expect(predictStreak(base)).toBe(7)
    expect(predictStreak({ ...base, color: 'YELLOW' })).toBe(7)
  })

  it('restarts at 1 for a Minimum past the yellow limit', () => {
    expect(predictStreak({ ...base, color: 'YELLOW', yellowResets: true })).toBe(1)
    expect(predictStreak({ ...base, color: 'GREEN', yellowResets: true })).toBe(7)
  })

  it('makes no guess for a miss, a changed mark, an unknown or untrusted streak', () => {
    expect(predictStreak({ ...base, color: 'RED' })).toBeNull()
    expect(predictStreak({ ...base, cellState: 'RED' })).toBeNull()
    expect(predictStreak({ ...base, cellState: 'YELLOW' })).toBeNull()
    expect(predictStreak({ ...base, streak: undefined })).toBeNull()
    expect(predictStreak({ ...base, trusted: false })).toBeNull()
  })
})
