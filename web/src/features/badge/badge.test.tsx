import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Task, WeekHabit, WeekView } from '../../api/types'
import { setBadgeOn } from '../../lib/badge'
import { jsonResponse, stubApi } from '../../test/http'
import { renderWithProviders } from '../../test/utils'
import { AppBadge } from './AppBadge'
import { BadgeSetting } from './BadgeSetting'

const TODAY = '2026-11-18'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'

function habit(id: number, name: string, state: 'PENDING' | 'GREEN'): WeekHabit {
  const closesAt = `${TODAY}T18:30:00Z`
  return { id, name, minText: '1', targetText: '2', frequency: 'DAILY', intervalDays: null, status: 'ACTIVE',
    current: { periodStart: TODAY, state, editable: true, note: null, closesAt },
    cells: [{ date: TODAY, periodStart: TODAY, state, editable: true, note: null, closesAt }] }
}
const week: WeekView = { start: '2026-11-16', today: TODAY, distribution: { green: 0, yellow: 0, red: 0, grey: 0, total: 0 },
  habits: [habit(1, 'Read', 'PENDING'), habit(2, 'Meditate', 'GREEN'), habit(3, 'Stretch', 'PENDING')] }
const task = (id: string, doneOn: string | null): Task => ({ id, text: id, scheduledOn: TODAY, doneOn, createdAt: `${TODAY}T05:00:00Z` })

function api() {
  return stubApi((r) => {
    if (r.url.startsWith('/api/stats/week')) return jsonResponse(week)
    if (r.url === '/api/tasks') return jsonResponse([task('milk', null), task('bill', TODAY)])
    return undefined
  })
}

function badgeApi() {
  const setAppBadge = vi.fn(async () => {})
  const clearAppBadge = vi.fn(async () => {})
  Object.assign(navigator, { setAppBadge, clearAppBadge })
  return { setAppBadge, clearAppBadge }
}

function asIPhone(permission: NotificationPermission, answer: NotificationPermission = permission) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE)
  Object.assign(navigator, { standalone: true })
  const requestPermission = vi.fn(async () => answer)
  vi.stubGlobal('Notification', { permission, requestPermission })
  return requestPermission
}

describe('app badge', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(`${TODAY}T06:30:00Z`))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
    for (const key of ['setAppBadge', 'clearAppBadge', 'standalone']) delete (navigator as unknown as Record<string, unknown>)[key]
  })

  it('shows unmarked habits plus open tasks on the icon while on, and clears it when turned off', async () => {
    api()
    const { setAppBadge, clearAppBadge } = badgeApi()
    setBadgeOn(true)
    renderWithProviders(<AppBadge />)

    await waitFor(() => expect(setAppBadge).toHaveBeenLastCalledWith(3))
    act(() => setBadgeOn(false))
    await waitFor(() => expect(clearAppBadge).toHaveBeenCalled())
  })

  it('leaves the icon alone while off', async () => {
    api()
    const { setAppBadge } = badgeApi()
    renderWithProviders(<><AppBadge /><BadgeSetting /></>)

    expect(await screen.findByRole('switch', { name: 'Badge on app icon' })).not.toBeChecked()
    expect(setAppBadge).not.toHaveBeenCalled()
  })

  it('on iPhone, asks for notification permission, then shows the count', async () => {
    api()
    badgeApi()
    const requestPermission = asIPhone('default', 'granted')
    renderWithProviders(<BadgeSetting />)

    fireEvent.click(screen.getByRole('switch', { name: 'Badge on app icon' }))
    await waitFor(() => expect(screen.getByRole('switch', { name: 'Badge on app icon' })).toBeChecked())
    expect(requestPermission).toHaveBeenCalled()
    expect(await screen.findByText('3 now · 2 habits, 1 task')).toBeInTheDocument()
  })

  it('on iPhone, stays off and says how to fix it when notifications are refused', async () => {
    api()
    badgeApi()
    asIPhone('default', 'denied')
    renderWithProviders(<BadgeSetting />)

    fireEvent.click(screen.getByRole('switch', { name: 'Badge on app icon' }))
    expect(await screen.findByText(/Notifications are off for No Reds/)).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Badge on app icon' })).not.toBeChecked()
    expect(screen.getByRole('switch', { name: 'Badge on app icon' })).toBeDisabled()
    expect(localStorage.getItem('appBadge')).toBeNull()
  })

  it('on iPhone in Safari, asks to add to the Home Screen first', () => {
    api()
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE)
    renderWithProviders(<BadgeSetting />)

    expect(screen.getByRole('switch', { name: 'Badge on app icon' })).toBeDisabled()
    expect(screen.getByText(/add No Reds to your Home Screen first/)).toBeInTheDocument()
  })

  it('on Android, is disabled with the reason', () => {
    api()
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ANDROID)
    renderWithProviders(<BadgeSetting />)

    expect(screen.getByRole('switch', { name: 'Badge on app icon' })).toBeDisabled()
    expect(screen.getByText('Android doesn’t show badges for web apps.')).toBeInTheDocument()
  })
})
