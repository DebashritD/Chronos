import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NeighbourContext } from '../../app/neighbour'
import { stubMedia } from '../../test/touch'
import type { Habit } from '../../api/types'
import { jsonResponse, problemResponse, requests, stubApi, type ApiRequest } from '../../test/http'
import { renderWithProviders } from '../../test/utils'
import { HabitsPage } from './HabitsPage'

const read: Habit = { id: 1, name: 'Read', minText: '1 page', targetText: '20 pages', frequency: 'DAILY',
  startDate: '2026-11-01', status: 'ACTIVE', yellowCap: true }
const run: Habit = { id: 2, name: 'Run', minText: '1 km', targetText: '5 km', frequency: 'EVERY_N_DAYS',
  intervalDays: 3, startDate: '2026-11-02', status: 'PAUSED', yellowCap: true }
const piano: Habit = { id: 3, name: 'Piano', minText: '5 min', targetText: '30 min', frequency: 'WEEKLY',
  startDate: '2026-10-01', status: 'ARCHIVED', yellowCap: true }

function api(overrides: (r: ApiRequest) => Response | undefined = () => undefined) {
  return stubApi((r) => {
    const custom = overrides(r)
    if (custom) return custom
    if (r.method === 'GET' && r.url === '/api/habits') return jsonResponse([read, run])
    if (r.method === 'GET' && r.url === '/api/stats/streaks')
      return jsonResponse([{ habitId: 1, name: 'Read', current: 31, best: 40, yellowRun: 0, yellowLimit: 2 }])
    if (r.method === 'GET' && r.url === '/api/habits?status=ARCHIVED') return jsonResponse([piano])
    return undefined
  })
}

const currentNames = () =>
  within(screen.getAllByRole('list')[0]).getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('HabitsPage', () => {
  it('lists current habits and keeps archived ones in a collapsed section', async () => {
    api()
    renderWithProviders(<HabitsPage />, { route: '/habits' })

    const readRow = await screen.findByRole('listitem', { name: 'Read' })
    expect(within(readRow).getByText(/daily · since 1 Nov/)).toBeInTheDocument()
    expect(within(readRow).getByText('Target').nextElementSibling).toHaveTextContent('20 pages')
    expect(within(readRow).getByText('Minimum').nextElementSibling).toHaveTextContent('1 page')
    expect(within(screen.getByRole('listitem', { name: 'Read' })).getByText(/≤2 minimums/)).toBeInTheDocument()
    const runRow = screen.getByRole('listitem', { name: 'Run' })
    expect(within(runRow).getByText(/every 3 days · since 2 Nov/)).toBeInTheDocument()
    expect(within(runRow).getByText('Paused')).toBeInTheDocument()
    expect(within(runRow).getByRole('button', { name: 'Resume Run' })).toBeInTheDocument()
    expect(await screen.findByText('Archived (1)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Unarchive Piano' })).toBeInTheDocument()
  })

  it('says when an upcoming habit starts', async () => {
    const yoga: Habit = { ...read, id: 9, name: 'Yoga', startDate: '2099-01-05' }
    api((r) => (r.method === 'GET' && r.url === '/api/habits' ? jsonResponse([yoga]) : undefined))
    renderWithProviders(<HabitsPage />, { route: '/habits' })

    const row = await screen.findByRole('listitem', { name: 'Yoga' })
    expect(within(row).getByText(/daily · starts Mon 5 Jan/)).toBeInTheDocument()
  })

  it('fades only the marks on a paused row, keeping text unfaded', async () => {
    api()
    renderWithProviders(<HabitsPage />, { route: '/habits' })

    const runRow = await screen.findByRole('listitem', { name: 'Run' })
    expect(runRow).not.toHaveClass('opacity-50')
    expect(within(runRow).getByRole('heading', { name: 'Run' })).not.toHaveClass('opacity-50')
    expect(within(runRow).getByText('Target').nextElementSibling).not.toHaveClass('opacity-50')
    runRow.querySelectorAll('[data-mark]').forEach((mark) => expect(mark).toHaveAttribute('data-dim'))
    expect(within(await screen.findByRole('listitem', { name: 'Read' })).getByText('Target').nextElementSibling?.querySelector('[data-mark]')).not.toHaveAttribute('data-dim')
  })

  it('shows an active habit’s run from the streaks', async () => {
    api()
    renderWithProviders(<HabitsPage />, { route: '/habits' })

    expect(await screen.findByRole('listitem', { name: 'Read' })).toHaveTextContent('31 run')
  })

  it('creates an every-N-days habit', async () => {
    const fetchMock = api((r) => (r.method === 'POST' ? jsonResponse({ ...run, id: 9, status: 'ACTIVE' }, 201) : undefined))
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'New habit' }))
    await user.type(screen.getByLabelText('Name'), 'Run')
    await user.type(screen.getByLabelText('Minimum'), '1 km')
    await user.type(screen.getByLabelText('Target'), '5 km')
    await user.selectOptions(screen.getByLabelText('Frequency'), 'EVERY_N_DAYS')
    await user.clear(screen.getByLabelText('Every how many days?'))
    await user.type(screen.getByLabelText('Every how many days?'), '3')
    await user.click(screen.getByRole('button', { name: 'Create habit' }))

    expect(await screen.findByRole('button', { name: 'New habit' })).toBeInTheDocument()
    expect(requests(fetchMock).find((r) => r.method === 'POST')).toEqual({
      method: 'POST',
      url: '/api/habits',
      body: { name: 'Run', minText: '1 km', targetText: '5 km', frequency: 'EVERY_N_DAYS', intervalDays: 3, yellowCap: true },
    })
  })

  it('opens New habit in a sheet that Escape closes, handing focus back', async () => {
    api()
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'New habit' }))
    const sheet = screen.getByRole('dialog', { name: 'New habit' })
    expect(sheet).toHaveAttribute('aria-modal', 'true')
    expect(within(sheet).getByLabelText('Name')).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New habit' })).toHaveFocus()
  })

  it('opens the form from the empty state', async () => {
    api((r) => (r.method === 'GET' ? jsonResponse([]) : undefined))
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'Create your first habit' }))

    expect(within(screen.getByRole('dialog', { name: 'New habit' })).getByLabelText('Name')).toBeInTheDocument()
  })

  it('only asks for an interval for every-N-days habits', async () => {
    api()
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'New habit' }))

    expect(screen.queryByLabelText('Every how many days?')).not.toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Frequency'), 'EVERY_N_DAYS')
    expect(screen.getByLabelText('Every how many days?')).toBeInTheDocument()
  })

  it('edits the texts and the yellow limit in a sheet', async () => {
    const fetchMock = api((r) => (r.method === 'PUT' ? jsonResponse({ ...read, name: 'Read more' }) : undefined))
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'Edit Read' }))
    const sheet = screen.getByRole('dialog', { name: 'Edit Read' })
    expect(within(sheet).getByText(/daily · since 1 Nov/)).toBeInTheDocument()
    expect(within(sheet).queryByLabelText('Frequency')).not.toBeInTheDocument()
    await user.clear(within(sheet).getByLabelText('Name'))
    await user.type(within(sheet).getByLabelText('Name'), 'Read more')
    await user.click(within(sheet).getByLabelText('Limit minimums in a row'))
    await user.click(within(sheet).getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('button', { name: 'Edit Read' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(requests(fetchMock).find((r) => r.method === 'PUT')).toEqual({
      method: 'PUT',
      url: '/api/habits/1',
      body: { name: 'Read more', minText: '1 page', targetText: '20 pages', yellowCap: false },
    })
  })

  it('changes the schedule by saving the texts, then starting a new habit that keeps the run', async () => {
    const fetchMock = api((r) => (r.method === 'PUT' || r.method === 'POST' ? jsonResponse(read) : undefined))
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'Edit Read' }))
    const sheet = screen.getByRole('dialog', { name: 'Edit Read' })
    await user.click(within(sheet).getByRole('button', { name: 'Change schedule' }))
    expect(within(sheet).getByText(/moves to Archived/)).toHaveTextContent('keeps your 31 run going until a day is missed')
    const start = within(sheet).getByRole('button', { name: 'Start new schedule' })
    expect(start).toBeDisabled()

    await user.selectOptions(within(sheet).getByLabelText('Frequency'), 'EVERY_N_DAYS')
    await user.clear(within(sheet).getByLabelText('Every how many days?'))
    await user.type(within(sheet).getByLabelText('Every how many days?'), '3')
    await user.click(start)

    expect(await screen.findByRole('button', { name: 'Edit Read' })).toBeInTheDocument()
    const writes = requests(fetchMock).filter((r) => r.method !== 'GET')
    expect(writes).toEqual([
      { method: 'PUT', url: '/api/habits/1', body: { name: 'Read', minText: '1 page', targetText: '20 pages', yellowCap: true } },
      { method: 'POST', url: '/api/habits/1/reschedule', body: { frequency: 'EVERY_N_DAYS', intervalDays: 3 } },
    ])
  })

  it('collapses the new schedule with Keep, back to a plain Save', async () => {
    api()
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'Edit Read' }))
    await user.click(screen.getByRole('button', { name: 'Change schedule' }))
    await user.click(screen.getByRole('button', { name: 'Keep daily' }))

    expect(screen.queryByLabelText('Frequency')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('offers no schedule change on a paused habit', async () => {
    api()
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'Edit Run' }))

    expect(screen.queryByRole('button', { name: 'Change schedule' })).not.toBeInTheDocument()
  })

  it('deletes an archived habit forever after confirming', async () => {
    const fetchMock = api((r) => (r.method === 'DELETE' ? new Response(null, { status: 204 }) : undefined))
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await screen.findByText('Archived (1)')
    expect(screen.queryByRole('button', { name: 'Delete Read' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete Piano' }))
    const sheet = screen.getByRole('dialog', { name: 'Delete Piano?' })
    await user.click(within(sheet).getByRole('button', { name: 'Cancel' }))
    expect(requests(fetchMock).some((r) => r.method === 'DELETE')).toBe(false)

    await user.click(screen.getByRole('button', { name: 'Delete Piano' }))
    await user.click(screen.getByRole('button', { name: 'Delete forever' }))

    expect(requests(fetchMock).find((r) => r.method === 'DELETE')).toMatchObject({ method: 'DELETE', url: '/api/habits/3' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('pauses and archives', async () => {
    const fetchMock = api((r) => (r.method === 'POST' ? jsonResponse(read) : undefined))
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'Pause Read' }))
    await user.click(screen.getByRole('button', { name: 'Archive Read' }))

    const posts = requests(fetchMock).filter((r) => r.method === 'POST').map((r) => r.url)
    expect(posts).toEqual(['/api/habits/1/pause', '/api/habits/1/archive'])
  })

  it('moves current habits up and down, never archived ones', async () => {
    let moved = false
    const fetchMock = api((r) => {
      if (r.method === 'POST') { moved = true; return new Response(null, { status: 204 }) }
      return r.method === 'GET' && r.url === '/api/habits' && moved ? jsonResponse([run, read]) : undefined
    })
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    expect(await screen.findByRole('button', { name: 'Move Read up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Run down' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: /Move Piano/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Move Read down' }))

    expect(currentNames()).toEqual(['Run', 'Read'])
    const move = requests(fetchMock).find((r) => r.method === 'POST')
    expect(move?.url).toBe('/api/habits/1/move')
    expect(move?.body).toEqual({ direction: 'DOWN' })
  })

  it('puts the order back when a move fails', async () => {
    api((r) => (r.method === 'POST' ? problemResponse(409, 'INVALID_STATE') : undefined))
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'Move Read down' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("That action isn't available")
    expect(currentNames()).toEqual(['Read', 'Run'])
  })

  it('shows action errors', async () => {
    api((r) => (r.method === 'POST' ? problemResponse(409, 'INVALID_STATE') : undefined))
    const { user } = renderWithProviders(<HabitsPage />, { route: '/habits' })

    await user.click(await screen.findByRole('button', { name: 'Pause Read' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("That action isn't available")
  })

  it('on a phone, puts the New habit button on the body so a swiping track can’t move it', async () => {
    stubMedia()
    api()
    renderWithProviders(<HabitsPage />, { route: '/habits' })

    await screen.findByRole('listitem', { name: 'Read' })
    expect(screen.getByRole('button', { name: 'New habit' }).parentElement).toBe(document.body)
  })

  it('draws no New habit button when shown as the swipe neighbour', async () => {
    stubMedia()
    api()
    renderWithProviders(<NeighbourContext value={true}><HabitsPage /></NeighbourContext>, { route: '/habits' })

    await screen.findByRole('listitem', { name: 'Read' })
    expect(screen.queryByRole('button', { name: 'New habit' })).not.toBeInTheDocument()
  })

  it('links back to Me', () => {
    api()
    renderWithProviders(<HabitsPage />, { route: '/habits' })

    expect(screen.getByRole('link', { name: 'Me' })).toHaveAttribute('href', '/settings')
  })
})
