import { MutationObserver, onlineManager } from '@tanstack/react-query'
import { act, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Habit, Me, Profile } from '../../api/types'
import { clearActiveProfile, saveActiveProfile } from '../../lib/activeProfile'
import { browserTimezone } from '../auth/session'
import type { CheckInVars } from '../checkin/patchWeek'
import { CHECK_IN_KEY } from '../checkin/queue'
import { jsonResponse, problemResponse, requests, stubApi } from '../../test/http'
import { BOB, renderWithProviders } from '../../test/utils'

const PERSONAL: Profile = { id: 1, position: 1, name: 'Personal', maxYellows: 2, enabled: true }
const WORK: Profile = { id: 7, position: 2, name: 'Work', maxYellows: 4, enabled: true }
const WORK_ON: Me = { ...BOB, profiles: [PERSONAL, WORK] }
import { AccountPage, unsyncedMarksCopy } from './AccountPage'

describe('AccountPage', () => {
  afterEach(() => {
    onlineManager.setOnline(true)
  })

  it('words the unsynced-marks question', () => {
    expect(unsyncedMarksCopy(1)).toBe('1 change hasn’t synced. Log out anyway?')
    expect(unsyncedMarksCopy(3)).toBe('3 changes haven’t synced. Log out anyway?')
  })

  it('asks before logging out with marks still waiting to sync', async () => {
    // The marks' writes hang, so they stay unsynced while online.
    const fetchMock = stubApi(() => undefined).mockImplementation(async (input: RequestInfo | URL) =>
      String(input) === '/api/auth/logout' ? new Response(null, { status: 200 }) : new Promise<Response>(() => {}))
    const { queryClient, user } = renderWithProviders(<AccountPage />, { route: '/settings' })
    for (const periodStart of ['2026-11-17', '2026-11-18']) {
      void new MutationObserver<void, Error, CheckInVars>(queryClient, { mutationKey: CHECK_IN_KEY })
        .mutate({ op: 'save', habitId: 1, periodStart, color: 'GREEN', note: null }).catch(() => undefined)
    }

    await user.click(screen.getByRole('button', { name: 'Log out' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('2 changes haven’t synced. Log out anyway?')

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(requests(fetchMock)).not.toContainEqual(expect.objectContaining({ url: '/api/auth/logout' }))

    await user.click(screen.getByRole('button', { name: 'Log out' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Log out' }))
    expect(await screen.findByTestId('location-display')).toHaveTextContent('/login')
  })

  it('can’t log out offline', async () => {
    stubApi(() => undefined)
    renderWithProviders(<AccountPage />, { route: '/settings' })

    act(() => onlineManager.setOnline(false))
    expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
    expect(screen.getByText('Connect to log out.')).toBeInTheDocument()

    act(() => onlineManager.setOnline(true))
    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()
    expect(screen.queryByText('Connect to log out.')).not.toBeInTheDocument()
  })

  it('won’t confirm a logout after going offline with the question open', async () => {
    stubApi(() => undefined).mockImplementation(() => new Promise<Response>(() => {}))
    const { queryClient, user } = renderWithProviders(<AccountPage />, { route: '/settings' })
    void new MutationObserver<void, Error, CheckInVars>(queryClient, { mutationKey: CHECK_IN_KEY })
      .mutate({ op: 'save', habitId: 1, periodStart: '2026-11-18', color: 'GREEN', note: null }).catch(() => undefined)

    await user.click(screen.getByRole('button', { name: 'Log out' }))
    const dialog = await screen.findByRole('alertdialog')
    act(() => onlineManager.setOnline(false))

    const confirm = within(dialog).getByRole('button', { name: 'Log out' })
    expect(confirm).toBeDisabled()
    await user.click(confirm)
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('shows the account', () => {
    stubApi(() => undefined)
    renderWithProviders(<AccountPage />, { route: '/settings' })

    expect(screen.getByRole('heading', { level: 1, name: 'Account' })).toBeInTheDocument()
    expect(screen.getByText('bob')).toBeInTheDocument()
    expect(screen.getByLabelText('Timezone')).toHaveValue('Asia/Kolkata')
  })

  it('switches the appearance on this device', async () => {
    stubApi(() => undefined)
    const { user } = renderWithProviders(<AccountPage />, { route: '/settings' })
    const appearance = screen.getByRole('group', { name: 'Appearance' })
    expect(within(appearance).getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(appearance).getByRole('button', { name: 'Dark' }))
    expect(within(appearance).getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    await user.click(within(appearance).getByRole('button', { name: 'Light' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    localStorage.removeItem('theme')
  })

  it('saves the timezone, defaulting to this device', async () => {
    const fetchMock = stubApi(({ method, body }) =>
      method === 'PUT' ? jsonResponse({ username: 'bob', ...(body as object) }) : undefined,
    )
    const { user } = renderWithProviders(<AccountPage />, { route: '/settings' })

    await user.click(screen.getByRole('button', { name: 'Use this device' }))
    expect(screen.getByLabelText('Timezone')).toHaveValue(browserTimezone())
    await user.click(screen.getByRole('button', { name: 'Save timezone' }))

    expect(await screen.findByText('Timezone saved')).toHaveAttribute('role', 'status')
    expect(requests(fetchMock).filter((r) => r.method !== 'GET')).toEqual([
      { method: 'PUT', url: '/api/auth/me', body: { timezone: browserTimezone() } },
    ])
  })

  it('changes the password', async () => {
    const fetchMock = stubApi(({ method }) =>
      method === 'PUT' ? jsonResponse({ username: 'bob', timezone: 'Asia/Kolkata' }) : undefined,
    )
    const { user } = renderWithProviders(<AccountPage />, { route: '/settings' })
    expect(screen.queryByLabelText('Current password')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    const sheet = screen.getByRole('dialog', { name: 'Change password' })

    await user.type(screen.getByLabelText('Current password'), 'old-password')
    await user.type(screen.getByLabelText('New password'), 'new-password')
    await user.click(within(sheet).getByRole('button', { name: 'Save password' }))

    expect(await screen.findByText('Password changed')).toHaveAttribute('role', 'status')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(requests(fetchMock).find((r) => r.method === 'PUT')?.body).toEqual({ currentPassword: 'old-password', newPassword: 'new-password' })
  })

  it('shows a wrong current password', async () => {
    stubApi(() => problemResponse(400, 'VALIDATION', 'currentPassword: is incorrect'))
    const { user } = renderWithProviders(<AccountPage />, { route: '/settings' })
    expect(screen.queryByLabelText('Current password')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    const sheet = screen.getByRole('dialog', { name: 'Change password' })

    await user.type(screen.getByLabelText('Current password'), 'nope-nope')
    await user.type(screen.getByLabelText('New password'), 'new-password')
    await user.click(within(sheet).getByRole('button', { name: 'Save password' }))

    expect(await within(sheet).findByRole('alert')).toHaveTextContent('Current password is incorrect.')
  })

  it('saves how many minimums in a row keep a streak', async () => {
    const fetchMock = stubApi(({ method }) =>
      method === 'PATCH' ? jsonResponse({ ...PERSONAL, maxYellows: 3 }) : undefined,
    )
    const { user } = renderWithProviders(<AccountPage />, { route: '/settings' })

    expect(screen.getByText('Minimums allowed in a row')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Minimums allowed in a row' })).toHaveTextContent('2')
    await user.click(screen.getByRole('button', { name: 'More' }))
    await user.click(screen.getByRole('button', { name: 'Save streak rule' }))

    expect(await screen.findByText('Streak rule saved')).toHaveAttribute('role', 'status')
    expect(requests(fetchMock)).toContainEqual({ method: 'PATCH', url: '/api/profiles/1', body: { maxYellows: 3 } })
  })

  describe('Profile', () => {
    afterEach(() => clearActiveProfile())

    it('turns Work on, which brings up the switch', async () => {
      const fetchMock = stubApi(({ method, url }) => (method === 'PUT' && url === '/api/profiles/work' ? jsonResponse(WORK) : undefined))
      const { user } = renderWithProviders(<AccountPage />, { route: '/settings' })
      expect(screen.queryByRole('group', { name: 'Profile' })).not.toBeInTheDocument()

      await user.click(screen.getByRole('switch', { name: 'Work profile' }))

      expect(await screen.findByRole('button', { name: 'Work' })).toHaveAttribute('aria-pressed', 'false')
      expect(screen.getByRole('switch', { name: 'Work profile' })).toHaveAttribute('aria-checked', 'true')
      expect(requests(fetchMock)).toContainEqual({ method: 'PUT', url: '/api/profiles/work', body: { enabled: true } })
    })

    it('saves the streak rule and a new name to the active profile', async () => {
      saveActiveProfile(7)
      const fetchMock = stubApi(({ method, body }) => (method === 'PATCH' ? jsonResponse({ ...WORK, ...(body as object) }) : undefined))
      const { user } = renderWithProviders(<AccountPage />, { route: '/settings', me: WORK_ON })
      expect(screen.getByRole('status', { name: 'Minimums allowed in a row' })).toHaveTextContent('4')

      await user.click(screen.getByRole('button', { name: 'Fewer' }))
      await user.click(screen.getByRole('button', { name: 'Save streak rule' }))
      await screen.findByText('Streak rule saved')

      await user.click(screen.getByRole('button', { name: 'Rename Work' }))
      await user.clear(screen.getByLabelText('Name for Work'))
      await user.type(screen.getByLabelText('Name for Work'), '  Clinic ')
      await user.click(screen.getByRole('button', { name: 'Save name' }))

      expect(await screen.findByRole('button', { name: 'Clinic' })).toHaveAttribute('aria-pressed', 'true')
      expect(requests(fetchMock).filter((r) => r.method === 'PATCH')).toEqual([
        { method: 'PATCH', url: '/api/profiles/7', body: { maxYellows: 3 } },
        { method: 'PATCH', url: '/api/profiles/7', body: { name: 'Clinic' } },
      ])
    })
  })

  it('stops the stepper at 1 and 7', async () => {
    stubApi(() => undefined)
    const { user } = renderWithProviders(<AccountPage />, { route: '/settings' })

    await user.click(screen.getByRole('button', { name: 'Fewer' }))
    expect(screen.getByRole('button', { name: 'Fewer' })).toHaveAttribute('aria-disabled', 'true')
    for (let i = 0; i < 6; i++) await user.click(screen.getByRole('button', { name: 'More' }))
    expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('status', { name: 'Minimums allowed in a row' })).toHaveTextContent('7')
  })

  it('keeps keyboard focus on the stepper button at a limit', async () => {
    stubApi(() => undefined)
    const { user } = renderWithProviders(<AccountPage />, { route: '/settings' })

    const fewer = screen.getByRole('button', { name: 'Fewer' })
    fewer.focus()
    await user.keyboard('{Enter}')
    expect(fewer).toHaveAttribute('aria-disabled', 'true')
    expect(fewer).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('status', { name: 'Minimums allowed in a row' })).toHaveTextContent('1')
  })

  it('logs out', async () => {
    const fetchMock = stubApi(({ url }) => (url === '/api/auth/logout' ? new Response(null, { status: 200 }) : undefined))
    const { user } = renderWithProviders(<AccountPage />, { route: '/settings' })

    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(await screen.findByTestId('location-display')).toHaveTextContent('/login')
    expect(requests(fetchMock)).toContainEqual({ method: 'POST', url: '/api/auth/logout', body: undefined })
  })

  describe('Habits', () => {
    const habit = (id: number, status: Habit['status']): Habit => ({ id, name: `Habit ${id}`, minText: '1', targetText: '2',
      frequency: 'DAILY', startDate: '2026-11-01', status, yellowCap: true })
    const habitsApi = () => stubApi(({ url }) => {
      if (url === '/api/habits') return jsonResponse([habit(1, 'ACTIVE'), habit(2, 'PAUSED')])
      if (url === '/api/habits?status=ARCHIVED') return jsonResponse([habit(3, 'ARCHIVED')])
      return undefined
    })

    it('counts active and archived habits', async () => {
      habitsApi()
      renderWithProviders(<AccountPage />, { route: '/settings' })

      const section = screen.getByRole('region', { name: 'Habits' })
      expect(await within(section).findByText('2 active · 1 archived')).toBeInTheDocument()
    })

    it('opens the New habit sheet and links to Manage habits', async () => {
      habitsApi()
      const { user } = renderWithProviders(<AccountPage />, { route: '/settings' })

      expect(screen.getByRole('link', { name: 'Manage habits' })).toHaveAttribute('href', '/habits')
      expect(screen.getByRole('link', { name: 'Replay intro' })).toHaveAttribute('href', '/welcome?replay')
      await user.click(screen.getByRole('button', { name: 'New habit' }))
      expect(screen.getByRole('dialog', { name: 'New habit' })).toBeInTheDocument()
    })
  })
})
