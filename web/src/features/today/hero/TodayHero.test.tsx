import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubMedia } from '../../../test/touch'
import type { Summary } from '../todaySummary'
import type { HeroPanel } from './heroPanels'
import { DWELL_MS, PAUSE_MS, TodayHero } from './TodayHero'

const summary: Summary = { headline: 'Good start', line: '1 of 2 marked.', tone: 'default', countdown: null, segments: ['GREEN', 'PENDING'],
  label: '1 of 2 marked: 1 target' }
const PANELS: HeroPanel[] = [
  { kind: 'streak', headline: 'Keep Read going', line: '4 days unbroken. 3 to its 7 seal.', track: 4, seal: 7 },
  { kind: 'today', summary, green: 1, yellow: 0, red: 0, total: 2 },
  { kind: 'tasks', headline: '2 left today', line: 'Next: Call bank', done: 1, total: 3 },
]

const draw = (panels = PANELS) => render(<MemoryRouter><TodayHero panels={panels} /></MemoryRouter>)
const current = () => screen.getAllByRole('button').find((b) => b.getAttribute('aria-current') === 'true')?.getAttribute('aria-label')
const tick = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })

describe('TodayHero', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('labels the panels and dots, with the Tasks panel linking to Tasks', () => {
    stubMedia()
    draw()
    expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual(['1 of 3: Streak', '2 of 3: Today', '3 of 3: Tasks'])
    expect(screen.getByRole('img', { name: '1 of 2 marked: 1 target' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /2 left today/ })).toHaveAttribute('href', '/tasks')
    expect(current()).toBe('Show Streak')
  })

  it('advances every dwell and loops back to the first panel', () => {
    stubMedia()
    draw()
    tick(DWELL_MS)
    expect(current()).toBe('Show Today')
    tick(DWELL_MS)
    expect(current()).toBe('Show Tasks')
    tick(DWELL_MS)
    expect(current()).toBe('Show Streak')
  })

  it('pauses after a dot tap, then carries on', () => {
    stubMedia()
    draw()
    fireEvent.click(screen.getByRole('button', { name: 'Show Tasks' }))
    expect(current()).toBe('Show Tasks')
    tick(PAUSE_MS - 1)
    expect(current()).toBe('Show Tasks')
    tick(1)
    tick(DWELL_MS)
    expect(current()).toBe('Show Streak')
  })

  it('never advances under reduced motion', () => {
    stubMedia({ reduced: true })
    draw()
    tick(DWELL_MS * 3)
    expect(current()).toBe('Show Streak')
  })

  it('has no dots with a single panel, and renders nothing with none', () => {
    stubMedia()
    const { unmount } = draw(PANELS.slice(2))
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    unmount()
    const { container } = draw([])
    expect(container).toBeEmptyDOMElement()
  })
})
