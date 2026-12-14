import { useSyncExternalStore } from 'react'

/** What the page tells the binding: how far a pull has gone (0–1), a refresh running, the server waking. */
export interface BindingState {
  pull: number
  refreshing: boolean
  waking: boolean
}

let state: BindingState = { pull: 0, refreshing: false, waking: false }
const listeners = new Set<() => void>()

export function setBindingState(patch: Partial<BindingState>): void {
  const next = { ...state, ...patch }
  if (next.pull === state.pull && next.refreshing === state.refreshing && next.waking === state.waking) return
  state = next
  listeners.forEach((l) => l())
}

export function getBindingState(): BindingState {
  return state
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useBindingState(): BindingState {
  return useSyncExternalStore(subscribe, getBindingState)
}
