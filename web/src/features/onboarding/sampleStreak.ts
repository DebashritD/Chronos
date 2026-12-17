import type { Color } from '../../api/types'

/**
 * The server's streak rule over a sample week, up to `today`: a miss or an unmarked past day resets it, an unmarked
 * today doesn't, and one Minimum more than `limit` in a row starts a new streak at 1.
 */
export function sampleStreak(marks: (Color | null)[], today: number, limit: number): { now: number; best: number } {
  let now = 0
  let best = 0
  let minimums = 0
  marks.slice(0, today + 1).forEach((mark, i) => {
    if (mark === null && i === today) return
    if (mark === null || mark === 'RED') {
      now = 0
      minimums = 0
    } else if (mark === 'YELLOW' && ++minimums > limit) {
      now = 1
      minimums = 1
    } else {
      if (mark === 'GREEN') minimums = 0
      now++
    }
    best = Math.max(best, now)
  })
  return { now, best }
}
