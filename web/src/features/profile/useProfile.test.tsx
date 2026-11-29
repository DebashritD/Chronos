import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Me } from '../../api/types'
import { clearActiveProfile, saveActiveProfile } from '../../lib/activeProfile'
import { jsonResponse, requests, stubApi } from '../../test/http'
import { BOB, renderWithProviders } from '../../test/utils'
import { useTasks } from '../tasks/api'
import { useProfile } from './useProfile'

const WORK_ON: Me = {
  ...BOB,
  profiles: [
    { id: 1, position: 1, name: 'Personal', maxYellows: 2, enabled: true },
    { id: 7, position: 2, name: 'Work', maxYellows: 4, enabled: true },
  ],
}
const WORK_OFF: Me = { ...WORK_ON, profiles: WORK_ON.profiles!.map((p) => (p.id === 7 ? { ...p, enabled: false } : p)) }

function Probe() {
  const { active, maxYellows, setActive } = useProfile()
  return (
    <button type="button" onClick={() => setActive(7)}>
      {active?.name}:{maxYellows}
    </button>
  )
}

function TaskList() {
  const { data } = useTasks()
  return <p>{data ? `${data.length} tasks` : 'loading'}</p>
}

afterEach(() => {
  clearActiveProfile()
  vi.unstubAllGlobals()
})

describe('useProfile', () => {
  it('falls back to Personal when the saved profile is unknown', () => {
    saveActiveProfile(99)
    renderWithProviders(<Probe />, { me: WORK_ON })
    expect(screen.getByRole('button')).toHaveTextContent('Personal:2')
  })

  it('falls back to Personal when Work is turned off', () => {
    saveActiveProfile(7)
    renderWithProviders(<Probe />, { me: WORK_OFF })
    expect(screen.getByRole('button')).toHaveTextContent('Personal:2')
  })

  it('switches to Work with its own streak rule and remembers it on this device', () => {
    renderWithProviders(<Probe />, { me: WORK_ON })
    act(() => screen.getByRole('button').click())
    expect(screen.getByRole('button')).toHaveTextContent('Work:4')
    expect(localStorage.getItem('chronos.profile')).toBe('7')
  })

  it("asks for the active profile's tasks", async () => {
    saveActiveProfile(7)
    const fetchMock = stubApi((r) => (r.url.startsWith('/api/tasks') ? jsonResponse([]) : undefined))
    renderWithProviders(<TaskList />, { me: WORK_ON })
    await waitFor(() => expect(screen.getByText('0 tasks')).toBeInTheDocument())
    expect(requests(fetchMock).map((r) => r.url)).toContain('/api/tasks?profile=7')
  })
})
