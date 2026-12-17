import { useSyncExternalStore } from 'react'

const KEY = 'appBadge'
const listeners = new Set<() => void>()

interface BadgeNavigator {
  setAppBadge?(count?: number): Promise<void>
  clearAppBadge?(): Promise<void>
  standalone?: boolean
}
const nav = () => navigator as Navigator & BadgeNavigator

export function readBadgeOn(): boolean {
  return localStorage.getItem(KEY) === 'on'
}

/** Saved on this device. Turning it off clears the icon straight away. */
export function setBadgeOn(on: boolean): void {
  if (on) localStorage.setItem(KEY, 'on')
  else {
    localStorage.removeItem(KEY)
    void nav().clearAppBadge?.().catch(() => undefined)
  }
  listeners.forEach((l) => l())
}

export function useBadgeOn(): boolean {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, readBadgeOn)
}

export function isIOS(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
}

/** Running from the home screen (iOS) or as an installed app. */
export function isInstalled(): boolean {
  return nav().standalone === true || (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches)
}

/**
 * Whether this device can show a count on the app icon. iPhone only does it for a Home Screen app that may notify;
 * Android only shows dots from real notifications, so web apps can't badge there.
 */
export type BadgeSupport = 'ok' | 'android' | 'install' | 'blocked' | 'unsupported'

export function badgeSupport(): BadgeSupport {
  if (/Android/.test(navigator.userAgent)) return 'android'
  if (isIOS() && !isInstalled()) return 'install'
  if (typeof nav().setAppBadge !== 'function') return 'unsupported'
  if (isIOS() && typeof Notification !== 'undefined' && Notification.permission === 'denied') return 'blocked'
  return 'ok'
}

/** iPhone needs notification permission before it shows badges; elsewhere this is a no-op. */
export async function allowBadge(): Promise<boolean> {
  if (!isIOS() || typeof Notification === 'undefined' || Notification.permission === 'granted') return true
  return (await Notification.requestPermission()) === 'granted'
}

export function showBadge(count: number): void {
  const n = nav()
  const done = count > 0 ? n.setAppBadge?.(count) : n.clearAppBadge?.()
  void done?.catch(() => undefined)
}
