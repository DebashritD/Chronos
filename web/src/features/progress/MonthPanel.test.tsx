import { onlineManager } from '@tanstack/react-query'
import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CellState, MonthView } from '../../api/types'
import { jsonResponse, requests, stubApi } from '../../test/http'
import { renderWithProviders } from '../../test/utils'
import { MonthPanel } from './MonthPanel'

const dates = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`)
const scores: (number | null)[] = [2, 0.3, 1, 1.25, 0.5]

const month: MonthView = {
  month: '2026-11',
  distribution: { green: 2, yellow: 1, red: 1, grey: 0, total: 4 },
  overview: dates.map((date, i) => ({ date, score: scores[i] ?? null })),
  habits: [
    { id: 1, name: 'Read', frequency: 'DAILY',
      cells: dates.map((date, i) => ({ date, state: ((['GREEN', 'RED'] as CellState[])[i] ?? 'PENDING') })) },
  ],
}

function api() {
  return stubApi(({ url }) => (url.startsWith('/api/stats/month') ? jsonResponse(month) : undefined))
}

describe('MonthPanel', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-18T06:30:00Z'))
  })
  afterEach(() => {
    vi.useRealTimers()
    onlineManager.setOnline(true)
  })

  it('asks to connect for a month that was never loaded', async () => {
    stubApi(() => undefined)
    onlineManager.setOnline(false)
    renderWithProviders(<MonthPanel toggle={null} />, { route: '/progress?view=month' })
    expect(await screen.findByText('Connect to load this month.')).toBeInTheDocument()
  })

  it('colors the overview on a red → green scale, Monday first', async () => {
    api()
    renderWithProviders(<MonthPanel toggle={null} />, { route: '/progress?view=month' })

    expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument()
    const overview = screen.getByRole('region', { name: 'Daily score' })
    expect(within(overview).getByRole('img', { name: 'Sun 1 Nov: score 2.0' })).toHaveClass('bg-score-4')
    expect(within(overview).getByRole('img', { name: 'Mon 2 Nov: score 0.3' })).toHaveClass('bg-score-0/30')
    expect(within(overview).getByRole('img', { name: 'Tue 3 Nov: score 1.0' })).toHaveClass('bg-score-2/30')
    expect(within(overview).getByRole('img', { name: 'Wed 4 Nov: score 1.3' })).toHaveClass('bg-score-3/30')
    expect(within(overview).getByRole('img', { name: 'Thu 5 Nov: score 0.5' })).toHaveClass('bg-score-1/30')
    expect(within(overview).getByRole('img', { name: 'Fri 6 Nov: nothing marked' })).toHaveClass('border-faint')
    // 1 Nov 2026 is a Sunday: six blanks before it.
    expect(overview.querySelectorAll('[data-blank]')).toHaveLength(6)
  })

  it('shows per-habit heatmaps, without a headline or distribution', async () => {
    api()
    renderWithProviders(<MonthPanel toggle={null} />, { route: '/progress?view=month' })

    const read = await screen.findByRole('region', { name: 'Read' })
    expect(screen.queryByRole('region', { name: 'Distribution' })).not.toBeInTheDocument()
    expect(screen.queryByText('November', { selector: 'p' })).not.toBeInTheDocument()
    expect(read).toHaveTextContent('50% target')
    expect(within(read).getByRole('img', { name: 'Read, Sun 1 Nov, Target hit' }).querySelector('[data-mark="GREEN"]')).not.toBeNull()
    expect(within(read).getByRole('img', { name: 'Read, Mon 2 Nov, Missed' }).querySelector('[data-mark="RED"]')).not.toBeNull()
  })

  it('rings today on the calendar', async () => {
    api()
    renderWithProviders(<MonthPanel toggle={null} />, { route: '/progress?view=month' })

    const overview = await screen.findByRole('region', { name: 'Daily score' })
    expect(within(overview).getByRole('img', { name: 'Wed 18 Nov: nothing marked, today' })).toHaveAttribute('aria-current', 'date')
  })

  it('shows the new month, unmarked, when the saved month is last month', async () => {
    vi.setSystemTime(new Date('2026-12-08T06:30:00Z'))
    api()
    renderWithProviders(<MonthPanel toggle={null} />, { route: '/progress?view=month' })

    expect(await screen.findByRole('heading', { name: 'December 2026' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Tue 8 Dec: nothing marked, today' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Read, Tue 8 Dec, Not marked yet' })).toBeInTheDocument()
  })

  it('moves between months', async () => {
    const fetchMock = api()
    const { user } = renderWithProviders(<MonthPanel toggle={null} />, { route: '/progress?view=month' })

    await user.click(await screen.findByRole('button', { name: 'Next month' }))

    expect(await screen.findByRole('button', { name: 'This month' })).toBeInTheDocument()
    expect(requests(fetchMock).map((r) => r.url)).toContain('/api/stats/month?month=2026-12')
  })
})
