import { useSyncExternalStore } from 'react'

/**
 * Streaks shown on Today right after a tap, before the server's refresh (which waits for the sync, or all day offline).
 * In memory only: a reload falls back to the server's value.
 */
interface Prediction {
  value: number
  /** The server's streak the prediction was based on; once the server reports anything else, it wins. */
  base: number
}

const predictions = new Map<string, Prediction>()
const sealed = new Set<string>()
const listeners = new Set<() => void>()
let version = 0

const keyOf = (habitId: number, periodStart: string) => `${habitId}:${periodStart}`

function changed(): void {
  version++
  listeners.forEach((listener) => listener())
}

export function predict(habitId: number, periodStart: string, value: number, base: number): void {
  predictions.set(keyOf(habitId, periodStart), { value, base })
  changed()
}

/** The streak to show for a habit's period: the prediction while the row is done and the server hasn't moved yet. */
export function shownStreak(habitId: number, periodStart: string, server: number | undefined, done: boolean): number | undefined {
  const prediction = predictions.get(keyOf(habitId, periodStart))
  return done && prediction && server === prediction.base ? prediction.value : server
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function usePredictedStreak(habitId: number, periodStart: string, server: number | undefined, done: boolean): number | undefined {
  useSyncExternalStore(subscribe, () => version)
  return shownStreak(habitId, periodStart, server, done)
}

/** True the first time this habit's period earns a seal, so un-marking and re-marking doesn't celebrate again. */
export function claimSeal(habitId: number, periodStart: string): boolean {
  const key = keyOf(habitId, periodStart)
  if (sealed.has(key)) return false
  sealed.add(key)
  return true
}

/** For tests: forget every prediction and claimed seal. */
export function resetPredictions(): void {
  predictions.clear()
  sealed.clear()
  changed()
}
