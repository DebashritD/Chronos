import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Task, WeekCell, WeekHabit, WeekView } from '../../api/types'
import { jsonResponse, requests, stubApi } from '../../test/http'
import { renderWithProviders } from '../../test/utils'
import { SpeakButton } from './SpeakButton'

const TODAY = '2026-11-18'

function habit(id: number, name: string): WeekHabit {
  const cell: WeekCell = { date: TODAY, periodStart: TODAY, state: 'PENDING', editable: true, note: null, closesAt: `${TODAY}T18:30:00Z` }
  return { id, name, minText: '1', targetText: '2', frequency: 'DAILY', intervalDays: null, status: 'ACTIVE',
    current: { periodStart: TODAY, state: 'PENDING', editable: true, note: null, closesAt: cell.closesAt! }, cells: [cell] }
}

const week: WeekView = { start: '2026-11-16', today: TODAY, distribution: { green: 0, yellow: 0, red: 0, grey: 0, total: 0 },
  habits: [habit(1, 'Read'), habit(2, 'Meditate')] }
const milk: Task = { id: 'm', text: 'Buy milk', scheduledOn: TODAY, doneOn: null, createdAt: `${TODAY}T05:00:00Z` }

function api() {
  return stubApi((r) => {
    if (r.url.startsWith('/api/stats/week')) return jsonResponse(week)
    if (r.url === '/api/stats/streaks') return jsonResponse([])
    if (r.method === 'GET' && r.url === '/api/tasks') return jsonResponse([milk])
    if (r.method === 'PUT' || r.method === 'DELETE') return new Response(null, { status: 204 })
    return undefined
  })
}

const writes = (fetch: ReturnType<typeof api>) => requests(fetch).filter((r) => r.method !== 'GET')

/** A stand-in for the browser's SpeechRecognition that the test drives by hand. */
class FakeRecognition {
  static last: FakeRecognition | null = null
  lang = ''
  continuous = false
  interimResults = false
  onresult: ((event: { results: { isFinal: boolean; 0: { transcript: string } }[] }) => void) | null = null
  onerror: ((event: { error: string }) => void) | null = null
  onend: (() => void) | null = null
  start = vi.fn()
  stop = vi.fn(() => this.onend?.())
  abort = vi.fn()
  constructor() { FakeRecognition.last = this }
  say(text: string) { this.onresult?.({ results: [{ isFinal: true, 0: { transcript: text } }] }) }
}

describe('SpeakButton', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(`${TODAY}T06:30:00Z`))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    FakeRecognition.last = null
  })

  it('without speech recognition, takes typed (keyboard-dictated) text, checks it, then saves marks and tasks', async () => {
    const fetch = api()
    renderWithProviders(<SpeakButton />)

    fireEvent.click(await screen.findByRole('button', { name: 'Speak' }))
    expect(screen.getByRole('dialog', { name: 'Say it' })).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'What happened today' }), { target: { value: 'read done, meditate half, milk done, walk the dog' } })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))

    const review = await screen.findByRole('dialog', { name: 'Is this right?' })
    expect(review).toHaveTextContent('“read done, meditate half, milk done, walk the dog”')
    expect(screen.getByRole('button', { name: 'Read: Target' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Meditate: Minimum' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Buy milk: Done' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Add “walk the dog” as a task' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save 4' }))

    await waitFor(() => expect(writes(fetch)).toHaveLength(4))
    const sent = writes(fetch)
    expect(sent).toContainEqual({ method: 'PUT', url: `/api/habits/1/check-ins/${TODAY}`, body: { color: 'GREEN', note: null } })
    expect(sent).toContainEqual({ method: 'PUT', url: `/api/habits/2/check-ins/${TODAY}`, body: { color: 'YELLOW', note: null } })
    expect(sent).toContainEqual(expect.objectContaining({ method: 'PUT', url: '/api/tasks/m', body: expect.objectContaining({ doneOn: TODAY }) }))
    expect(sent).toContainEqual(expect.objectContaining({ method: 'PUT', body: expect.objectContaining({ text: 'Walk the dog', scheduledOn: TODAY, doneOn: null }) }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Saved 4')
  })

  it('cycles a mark, skips a task, and saves only what is left', async () => {
    const fetch = api()
    renderWithProviders(<SpeakButton />)
    fireEvent.click(await screen.findByRole('button', { name: 'Speak' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'What happened today' }), { target: { value: 'read done milk done' } })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Read: Target' }))
    fireEvent.click(screen.getByRole('button', { name: 'Read: Minimum' }))
    expect(screen.getByRole('button', { name: 'Read: Missed' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Buy milk: Done' }))
    expect(screen.getByRole('button', { name: 'Buy milk: Skip' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save 1' }))

    await waitFor(() => expect(writes(fetch)).toEqual([
      { method: 'PUT', url: `/api/habits/1/check-ins/${TODAY}`, body: { color: 'RED', note: null } },
    ]))
  })

  it('undoes everything it saved', async () => {
    const fetch = api()
    renderWithProviders(<SpeakButton />)
    fireEvent.click(await screen.findByRole('button', { name: 'Speak' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'What happened today' }), { target: { value: 'read done, milk done, add call mum' } })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Save 3' }))
    await waitFor(() => expect(writes(fetch)).toHaveLength(3))
    const added = writes(fetch).find((r) => (r.body as Task | undefined)?.text === 'Call mum')!

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

    await waitFor(() => expect(writes(fetch)).toHaveLength(6))
    const undone = writes(fetch).slice(3)
    expect(undone).toContainEqual({ method: 'DELETE', url: `/api/habits/1/check-ins/${TODAY}`, body: undefined })
    expect(undone).toContainEqual(expect.objectContaining({ method: 'PUT', url: '/api/tasks/m', body: expect.objectContaining({ doneOn: null }) }))
    expect(undone).toContainEqual({ method: 'DELETE', url: added.url, body: undefined })
  })

  it('listens, shows what it heard, and goes to the check when talking is done', async () => {
    vi.stubGlobal('SpeechRecognition', FakeRecognition)
    api()
    renderWithProviders(<SpeakButton />)

    fireEvent.click(await screen.findByRole('button', { name: 'Speak' }))
    const rec = FakeRecognition.last!
    expect(rec.start).toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Listening…' })).toBeInTheDocument()
    act(() => rec.say('read done meditate half'))
    expect(screen.getByText('read done meditate half')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Done talking' }))

    expect(await screen.findByRole('dialog', { name: 'Is this right?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Read: Target' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Meditate: Minimum' })).toBeInTheDocument()
  })

  it('falls back to typing when the mic is blocked', async () => {
    vi.stubGlobal('SpeechRecognition', FakeRecognition)
    api()
    renderWithProviders(<SpeakButton />)

    fireEvent.click(await screen.findByRole('button', { name: 'Speak' }))
    act(() => { FakeRecognition.last!.onerror?.({ error: 'not-allowed' }); FakeRecognition.last!.onend?.() })

    expect(screen.getByRole('dialog', { name: 'Say it' })).toBeInTheDocument()
    expect(screen.getByText(/Voice isn’t available here/)).toBeInTheDocument()
  })
})
