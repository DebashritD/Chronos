import { afterEach, describe, expect, it } from 'vitest'
import { claimSeal, predict, resetPredictions, shownStreak } from './predictedStreak'

describe('predicted streaks', () => {
  afterEach(() => resetPredictions())

  it('shows the prediction on a done row while the server still reports the old streak', () => {
    predict(5, '2026-11-18', 15, 14)
    expect(shownStreak(5, '2026-11-18', 14, true)).toBe(15)
    expect(shownStreak(5, '2026-11-18', 14, false)).toBe(14)
    expect(shownStreak(5, '2026-11-19', 14, true)).toBe(14)
  })

  it('lets the server win once its value changes', () => {
    predict(5, '2026-11-18', 1, 9)
    expect(shownStreak(5, '2026-11-18', 9, true)).toBe(1)
    expect(shownStreak(5, '2026-11-18', 1, true)).toBe(1)
    expect(shownStreak(5, '2026-11-18', 10, true)).toBe(10)
  })

  it('claims a seal once per habit and period', () => {
    expect(claimSeal(5, '2026-11-18')).toBe(true)
    expect(claimSeal(5, '2026-11-18')).toBe(false)
    expect(claimSeal(5, '2026-11-19')).toBe(true)
  })
})
