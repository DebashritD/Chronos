import { describe, expect, it } from 'vitest'
import { sampleStreak } from './sampleStreak'

describe('sampleStreak', () => {
  it('counts up to today and does not break on an unmarked today', () => {
    expect(sampleStreak(['GREEN', 'GREEN', null], 2, 2)).toEqual({ now: 2, best: 2 })
    expect(sampleStreak(['GREEN', 'GREEN', 'YELLOW'], 2, 2)).toEqual({ now: 3, best: 3 })
  })

  it('resets on a miss or an unmarked past day', () => {
    expect(sampleStreak(['GREEN', 'RED', 'GREEN'], 2, 2)).toEqual({ now: 1, best: 1 })
    expect(sampleStreak(['GREEN', null, 'GREEN'], 2, 2)).toEqual({ now: 1, best: 1 })
  })

  it('starts a new streak at 1 on one Minimum past the limit', () => {
    expect(sampleStreak(['YELLOW', 'YELLOW', 'YELLOW'], 2, 2)).toEqual({ now: 1, best: 2 })
    expect(sampleStreak(['YELLOW', 'YELLOW', 'YELLOW'], 2, 3)).toEqual({ now: 3, best: 3 })
  })

  it('ignores days after today', () => {
    expect(sampleStreak(['GREEN', 'GREEN', 'GREEN', null, null], 2, 2)).toEqual({ now: 3, best: 3 })
  })
})
