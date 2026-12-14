import { MutationObserver, onlineManager } from '@tanstack/react-query'
import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { stubApi } from '../test/http'
import { renderWithProviders } from '../test/utils'
import { CHECK_IN_KEY } from '../features/checkin/queue'
import type { CheckInVars } from '../features/checkin/patchWeek'
import { BindingHoles } from './BindingHoles'
import { setBindingState } from './bindingState'
import { SyncStatus } from './SyncStatus'

const holes = () => screen.queryByTestId('binding-holes')

describe('BindingHoles', () => {
  afterEach(() => {
    act(() => {
      onlineManager.setOnline(true)
      setBindingState({ pull: 0, refreshing: false, waking: false })
    })
  })

  it('ripples as soon as an upload starts, with no text on the page', async () => {
    stubApi(() => undefined)
    const { queryClient } = renderWithProviders(<><BindingHoles /><SyncStatus /></>)
    expect(holes()).not.toBeInTheDocument()

    let finish = () => {}
    act(() => {
      void new MutationObserver<void, Error, CheckInVars>(queryClient, {
        mutationKey: CHECK_IN_KEY,
        mutationFn: () => new Promise<void>((resolve) => { finish = resolve }),
      }).mutate({ op: 'clear', habitId: 1, periodStart: '2026-11-18' })
    })
    await waitFor(() => expect(holes()).toHaveAttribute('data-mode', 'ripple'))
    expect(screen.getByText('Syncing 1…')).toHaveClass('sr-only')

    act(() => finish())
    await waitFor(() => expect(holes()).not.toBeInTheDocument())
  })

  it('goes hollow offline, and the page note says so', () => {
    stubApi(() => undefined)
    act(() => onlineManager.setOnline(false))
    renderWithProviders(<><BindingHoles /><SyncStatus /></>)
    expect(holes()).toHaveAttribute('data-mode', 'hollow')
    expect(screen.getByText('Offline')).toBeInTheDocument()
  })

  it('fills further the further you pull, ripples while refreshing, breathes while the server wakes', () => {
    stubApi(() => undefined)
    renderWithProviders(<BindingHoles />)
    act(() => setBindingState({ pull: 0.2 }))
    expect(holes()).toHaveAttribute('data-mode', 'fill')
    const short = parseFloat(holes()!.style.maskSize)
    act(() => setBindingState({ pull: 0.9 }))
    expect(parseFloat(holes()!.style.maskSize)).toBeGreaterThan(short)

    act(() => setBindingState({ pull: 0, refreshing: true }))
    expect(holes()).toHaveAttribute('data-mode', 'ripple')

    act(() => setBindingState({ refreshing: false, waking: true }))
    expect(holes()).toHaveAttribute('data-mode', 'pulse')
  })
})
