import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Task } from '../../api/types'
import { jsonResponse, requests, stubApi } from '../../test/http'
import { renderWithProviders } from '../../test/utils'
import { DonePage } from './DonePage'

const bills: Task = { id: 'a', text: 'Pay bills', scheduledOn: '2026-11-17', doneOn: '2026-11-17', createdAt: '2026-11-17T05:00:00Z' }
const bike: Task = { id: 'b', text: 'Fix bike', scheduledOn: '2026-11-10', doneOn: '2026-11-14', createdAt: '2026-11-10T05:00:00Z' }
const card: Task = { id: 'c', text: 'Buy card', scheduledOn: '2026-11-14', doneOn: '2026-11-14', createdAt: '2026-11-14T05:00:00Z' }
const open: Task = { id: 'd', text: 'Call the plumber', scheduledOn: '2026-11-18', doneOn: null, createdAt: '2026-11-18T05:00:00Z', position: 1000 }

/** A stub server that keeps what it's sent, so the refetch after a write sees it. */
function api(done: Task[] = [bills, bike, card]) {
  let list = [open, ...done]
  return stubApi((r) => {
    if (r.method === 'GET' && r.url === '/api/tasks/done') return jsonResponse(list.filter((t) => t.doneOn !== null && t.doneOn < '2026-11-18'))
    if (r.method === 'GET' && r.url === '/api/tasks') return jsonResponse(list.filter((t) => t.doneOn === null))
    const id = r.url.replace(/^\/api\/tasks\/([^?]+).*$/, '$1')
    if (r.method === 'PUT') {
      const saved = { ...(r.body as Task), id }
      list = [...list.filter((t) => t.id !== id), saved]
      return jsonResponse(saved)
    }
    if (r.method === 'DELETE') {
      list = list.filter((t) => t.id !== id)
      return new Response(null, { status: 204 })
    }
    return undefined
  })
}
const writes = (f: ReturnType<typeof stubApi>) => requests(f).filter((r) => r.method !== 'GET')

describe('DonePage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-18T06:30:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('groups the last 30 days by day, newest first, with counts and the carry note', async () => {
    api()
    renderWithProviders(<DonePage />, { route: '/tasks/done' })
    const yesterday = await screen.findByRole('region', { name: 'Yesterday' })
    expect(within(yesterday).getByText('1')).toBeInTheDocument()
    expect(within(yesterday).getByRole('listitem', { name: 'Pay bills' })).toBeInTheDocument()
    const saturday = screen.getByRole('region', { name: 'Sat 14 Nov' })
    expect(within(saturday).getAllByRole('listitem').map((li) => li.getAttribute('aria-label'))).toEqual(['Fix bike', 'Buy card'])
    expect(within(saturday).getByText('carried 4 days')).toBeInTheDocument()
    expect(screen.getByText('3 tasks')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tasks' })).toHaveAttribute('href', '/tasks')
    expect(screen.getByText('Done tasks older than 30 days are cleared.')).toBeInTheDocument()
  })

  it('says so when nothing was done', async () => {
    api([])
    renderWithProviders(<DonePage />, { route: '/tasks/done' })
    expect(await screen.findByText('Nothing done in the last 30 days.')).toBeInTheDocument()
  })

  it('un-ticking moves it to the end of today, and Undo puts it back', async () => {
    const f = api()
    const { user } = renderWithProviders(<DonePage />, { route: '/tasks/done' })
    await screen.findByRole('listitem', { name: 'Pay bills' })
    await waitFor(() => expect(requests(f).some((r) => r.url === '/api/tasks')).toBe(true))
    await user.click(screen.getByRole('checkbox', { name: 'Done: Pay bills' }))
    await waitFor(() => expect(screen.queryByRole('listitem', { name: 'Pay bills' })).not.toBeInTheDocument())
    expect(screen.getByRole('status')).toHaveTextContent('Moved to today')
    await waitFor(() => expect(writes(f)[0]?.body).toMatchObject({ doneOn: null, scheduledOn: '2026-11-18', position: 2000 }))

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(await screen.findByRole('listitem', { name: 'Pay bills' })).toBeInTheDocument()
    await waitFor(() => expect(writes(f)[1]?.body).toMatchObject({ doneOn: '2026-11-17', scheduledOn: '2026-11-17' }))
  })

  it('the hold menu does it again today as a new task, and deletes with Undo', async () => {
    const f = api()
    const { user } = renderWithProviders(<DonePage />, { route: '/tasks/done' })
    fireEvent.contextMenu(await screen.findByRole('listitem', { name: 'Fix bike' }))
    await user.click(screen.getByRole('button', { name: 'Do again today' }))
    await waitFor(() => expect(writes(f)).toHaveLength(1))
    expect(writes(f)[0].url).not.toBe('/api/tasks/b')
    expect(writes(f)[0].body).toMatchObject({ text: 'Fix bike', scheduledOn: '2026-11-18', doneOn: null })
    expect(screen.getByRole('listitem', { name: 'Fix bike' })).toBeInTheDocument()

    fireEvent.contextMenu(screen.getByRole('listitem', { name: 'Buy card' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('listitem', { name: 'Buy card' })).not.toBeInTheDocument())
    await waitFor(() => expect(writes(f)[1]).toMatchObject({ method: 'DELETE', url: '/api/tasks/c' }))
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(await screen.findByRole('listitem', { name: 'Buy card' })).toBeInTheDocument()
  })

  it('a touch hold opens the menu without un-ticking', async () => {
    const f = api()
    renderWithProviders(<DonePage />, { route: '/tasks/done' })
    const box = await screen.findByRole('checkbox', { name: 'Done: Pay bills' })
    fireEvent.pointerDown(box, { pointerType: 'touch', clientX: 10, clientY: 10 })
    expect(await screen.findByRole('button', { name: 'Not done, back to today' }, { timeout: 1000 })).toBeInTheDocument()
    fireEvent.pointerUp(box)
    fireEvent.click(box)
    expect(box).toBeChecked()
    expect(writes(f)).toHaveLength(0)
  })
})
