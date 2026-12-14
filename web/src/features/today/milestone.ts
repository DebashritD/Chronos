import type { CellState, Color } from '../../api/types'

export type MilestoneTier = 3 | 7 | 15 | 30

/** How long a slip stays before it peels: longer for bigger milestones. */
export const SEAL_HOLD: Record<MilestoneTier, number> = { 3: 1300, 7: 1600, 15: 1900, 30: 2400 }
export const PLAIN_HOLD = 460
export const PEEL_MS = 520

/** The celebration tier when a streak lands exactly on a milestone: 3, 7, 15, 30, then every 30. */
export function milestoneFor(streak: number): MilestoneTier | null {
  if (streak === 3 || streak === 7 || streak === 15) return streak
  return streak >= 30 && streak % 30 === 0 ? 30 : null
}

/** The highest milestone at or below the streak; 0 before the first. */
export function lastMilestone(streak: number): number {
  if (streak >= 30) return 30 * Math.floor(streak / 30)
  return [15, 7, 3].find((m) => streak >= m) ?? 0
}

/** The lowest milestone above the streak. */
export function nextMilestone(streak: number): number {
  return [3, 7, 15, 30].find((m) => streak < m) ?? 30 * (Math.floor(streak / 30) + 1)
}

interface PredictInput {
  cellState: CellState
  color: Color
  /** The streak the server last reported; it counts closed periods only, so an open period isn't in it yet. */
  streak: number | undefined
  /** True when a Minimum now would restart the streak (the habit is at its yellow limit). */
  yellowResets: boolean
  /** False while an earlier mark for this habit is still queued, so `streak` may be stale. */
  trusted: boolean
}

/** The streak right after a Today tap, before the server confirms it; null when it can't be known. */
export function predictStreak({ cellState, color, streak, yellowResets, trusted }: PredictInput): number | null {
  if (color === 'RED' || cellState !== 'PENDING' || streak === undefined || !trusted) return null
  return color === 'YELLOW' && yellowResets ? 1 : streak + 1
}
