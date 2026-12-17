import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { jsonResponse, problemResponse, requests, stubApi } from '../../test/http'
import { BOB, renderWithProviders } from '../../test/utils'
import { OnboardingFlow } from './OnboardingFlow'

const NEW = { ...BOB, onboarded: false }
const HABIT = { id: 7, name: 'Workout', minText: '10 min', targetText: '45 min', frequency: 'DAILY', startDate: '2026-11-27', status: 'ACTIVE', yellowCap: true }

function api(existing: unknown[] = [], failName?: string) {
  let id = 10
  return stubApi(({ method, url, body }) => {
    if (method === 'GET' && url.startsWith('/api/habits')) return jsonResponse(existing)
    if (method === 'POST' && url === '/api/habits') {
      const b = body as { name: string }
      if (b.name === failName) return problemResponse(503, 'UNAVAILABLE', 'Server is waking up')
      return jsonResponse({ ...HABIT, ...b, id: id++ }, 201)
    }
    if (method === 'POST' && url === '/api/auth/me/onboarded') return new Response(null, { status: 204 })
    return undefined
  })
}

type User = ReturnType<typeof renderWithProviders>['user']

async function skipToGoals(user: User) {
  await user.click(screen.getByRole('button', { name: 'Skip' }))
  expect(await screen.findByRole('heading', { name: 'What do you want to get better at?' })).toHaveFocus()
}

async function createPicks(user: User, names: string[]) {
  await skipToGoals(user)
  for (const name of names) await user.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }))
  await user.click(screen.getByRole('button', { name: 'Next' }))
  await user.click(screen.getByRole('button', { name: /^Create \d habits?$/ }))
}

describe('OnboardingFlow', () => {
  it('walks Welcome → Why → Goals; only the first two can skip', async () => {
    api()
    const { user } = renderWithProviders(<OnboardingFlow replay={false} />, { me: NEW })
    expect(screen.getByText('Hi, bob')).toBeInTheDocument()
    expect(screen.getByText('Step 1 of 8')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Let’s begin' }))
    expect(screen.getByRole('heading', { name: 'Streaks don’t die on busy days. They die on lazy days.' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Skip' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'What do you want to get better at?' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Skip' })).not.toBeInTheDocument()
  })

  it('picks up to 3 goals, including one of your own', async () => {
    api()
    const { user } = renderWithProviders(<OnboardingFlow replay={false} />, { me: NEW })
    await skipToGoals(user)
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /^Read/ }))
    await user.type(screen.getByRole('textbox', { name: 'Add your own' }), 'Guitar{Enter}')
    expect(screen.getByRole('button', { name: /^Guitar/ })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: /^Diet/ }))

    expect(screen.getByText('3 of 3 picked')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Walk/ })).toBeDisabled()
    expect(screen.getByRole('textbox', { name: 'Add your own' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled()
  })

  it('creates the picks with their levels, marks onboarded, then practises with them', async () => {
    const fetchMock = api()
    const { user } = renderWithProviders(<OnboardingFlow replay={false} />, { me: NEW })
    await skipToGoals(user)
    await user.click(screen.getByRole('button', { name: /^Read/ }))
    await user.type(screen.getByRole('textbox', { name: 'Add your own' }), 'Guitar{Enter}')
    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('textbox', { name: 'Read minimum' })).toHaveValue('5 pages')
    const create = screen.getByRole('button', { name: 'Create 2 habits' })
    expect(create).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: 'Guitar minimum' }), '1 song')
    await user.type(screen.getByRole('textbox', { name: 'Guitar target' }), '30 min')
    await user.click(create)

    expect(await screen.findByRole('heading', { name: 'Marking is one tap.' })).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Read' })).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Guitar' })).toBeInTheDocument()
    expect(requests(fetchMock).filter((r) => r.method === 'POST')).toEqual([
      { method: 'POST', url: '/api/habits', body: { name: 'Read', minText: '5 pages', targetText: '20 pages', frequency: 'DAILY', yellowCap: true } },
      { method: 'POST', url: '/api/habits', body: { name: 'Guitar', minText: '1 song', targetText: '30 min', frequency: 'DAILY', yellowCap: true } },
      { method: 'POST', url: '/api/auth/me/onboarded', body: undefined },
    ])
  })

  it('keeps the fields after a failed create and retries only what is missing', async () => {
    const fetchMock = api([], 'Read')
    const { user } = renderWithProviders(<OnboardingFlow replay={false} />, { me: NEW })
    await createPicks(user, ['Workout', 'Read'])

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Read minimum' })).toHaveValue('5 pages')
    const posted = (mock: typeof fetchMock) =>
      requests(mock).filter((r) => r.url === '/api/habits' && r.method === 'POST').map((r) => (r.body as { name: string }).name)
    expect(posted(fetchMock)).toEqual(['Workout', 'Read'])
    const retry = api()
    await user.click(screen.getByRole('button', { name: 'Create 2 habits' }))

    expect(await screen.findByRole('heading', { name: 'Marking is one tap.' })).toBeInTheDocument()
    expect(posted(retry)).toEqual(['Read'])
  })

  it('on replay with habits, skips the levels, practises with them and never marks onboarded', async () => {
    const fetchMock = api([HABIT])
    const { user } = renderWithProviders(<OnboardingFlow replay />)
    await user.click(screen.getByRole('button', { name: 'Skip' }))
    expect(await screen.findByRole('heading', { name: 'You already have habits.' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(await screen.findByRole('heading', { name: 'Marking is one tap.' })).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Workout' })).toBeInTheDocument()
    expect(requests(fetchMock).some((r) => r.url === '/api/auth/me/onboarded')).toBe(false)
  })

  it('ends on Tasks and goes to Today', async () => {
    api()
    const { user } = renderWithProviders(<OnboardingFlow replay={false} />, { me: NEW, route: '/welcome' })
    await createPicks(user, ['Workout'])
    await screen.findByRole('heading', { name: 'Marking is one tap.' })
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('heading', { name: 'Put it on your home screen.' })).toBeInTheDocument()
    expect(screen.getByText(/is on your Today/)).toHaveTextContent('Workout is on your Today.')
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'One-offs go in Tasks.' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Go to Today' }))
    expect(screen.getByTestId('location-display')).toHaveTextContent(/^\/$/)
  })

  it('leaves out Install when already on the home screen', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('standalone'), addEventListener() {}, removeEventListener() {} }))
    api()
    const { user } = renderWithProviders(<OnboardingFlow replay={false} />, { me: NEW })
    expect(screen.getByText('Step 1 of 7')).toBeInTheDocument()
    await createPicks(user, ['Workout'])
    await screen.findByRole('heading', { name: 'Marking is one tap.' })
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'One-offs go in Tasks.' })).toBeInTheDocument()
    expect(screen.getByText('Step 7 of 7')).toBeInTheDocument()
  })
})

describe('practice screens', () => {
  async function toMarking(user: User, names: string[]) {
    await createPicks(user, names)
    await screen.findByRole('heading', { name: 'Marking is one tap.' })
  }

  it('Marking stamps a row on tap, and the mic sample marks the first two', async () => {
    const fetchMock = api()
    const { user } = renderWithProviders(<OnboardingFlow replay={false} />, { me: NEW })
    await toMarking(user, ['Workout', 'Read'])
    const before = fetchMock.mock.calls.length

    await user.click(within(screen.getByRole('article', { name: 'Workout' })).getByRole('button', { name: 'Minimum' }))
    expect(within(screen.getByRole('article', { name: 'Workout' })).getByText('Minimum done')).toBeInTheDocument()

    expect(screen.getByText('“Workout done, read minimum.”')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try the mic' }))
    expect(await within(screen.getByRole('article', { name: 'Read' })).findByText('Minimum done', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(within(screen.getByRole('article', { name: 'Workout' })).getByText('Target hit')).toBeInTheDocument()
    expect(fetchMock.mock.calls.length).toBe(before)
  })

  it('Progress earns the first seal when today makes 3 in a row', async () => {
    api()
    const { user } = renderWithProviders(<OnboardingFlow replay={false} />, { me: NEW })
    await toMarking(user, ['Workout'])
    await user.click(screen.getByRole('button', { name: 'Next' }))

    const row = screen.getByRole('listitem', { name: 'Workout' })
    expect(row).toHaveTextContent('Current streak 2')
    expect(row).toHaveTextContent('No seal yet')
    await user.click(screen.getByRole('button', { name: 'Workout, today: Unmarked' }))

    expect(row).toHaveTextContent('Current streak 3')
    expect(row).toHaveTextContent('Seal 3')
    expect(screen.getByRole('status')).toHaveTextContent('First seal earned. Next one at 7 days.')
  })

  it('Tasks ticks a task off and adds new ones, saving nothing', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('standalone'), addEventListener() {}, removeEventListener() {} }))
    const fetchMock = api()
    const { user } = renderWithProviders(<OnboardingFlow replay={false} />, { me: NEW })
    await toMarking(user, ['Workout'])
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    const before = fetchMock.mock.calls.length

    await user.click(screen.getByRole('checkbox', { name: 'Call the bank' }))
    expect(screen.getByRole('checkbox', { name: 'Call the bank' })).toBeChecked()
    await user.type(screen.getByRole('textbox', { name: 'Add a task' }), 'Buy milk{Enter}')
    expect(screen.getByRole('checkbox', { name: 'Buy milk' })).not.toBeChecked()
    expect(fetchMock.mock.calls.length).toBe(before)
  })
})
