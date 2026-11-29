import { useSyncExternalStore } from 'react'

export type ThemePref = 'system' | 'light' | 'dark'
export type Theme = 'light' | 'dark'

// index.html repeats the key, the query and the dark colour so the first paint is already themed.
const KEY = 'theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'
/** The binding colour, so the status bar runs into it. */
const STATUS_BAR: Record<Theme, string> = { light: '#2c2a27', dark: '#0e0d0b' }
const listeners = new Set<() => void>()

export function resolveTheme(pref: ThemePref, prefersDark: boolean): Theme {
  return pref === 'system' ? (prefersDark ? 'dark' : 'light') : pref
}

export function readThemePref(): ThemePref {
  const saved = localStorage.getItem(KEY)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

export function saveThemePref(pref: ThemePref): void {
  if (pref === 'system') localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, pref)
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', STATUS_BAR[theme])
}

function prefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches
}

export function setThemePref(pref: ThemePref): void {
  saveThemePref(pref)
  applyTheme(resolveTheme(pref, prefersDark()))
  listeners.forEach((l) => l())
}

/** Follows the phone switching dark mode while the app is open (for System). */
export function startTheme(): void {
  applyTheme(resolveTheme(readThemePref(), prefersDark()))
  if (typeof window.matchMedia !== 'function') return
  window.matchMedia(DARK_QUERY).addEventListener('change', () => applyTheme(resolveTheme(readThemePref(), prefersDark())))
}

export function useThemePref(): ThemePref {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, readThemePref)
}
