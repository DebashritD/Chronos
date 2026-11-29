import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Me } from '../../api/types'
import { clearActiveProfile } from '../../lib/activeProfile'
import { BOB, renderWithProviders } from '../../test/utils'
import { ProfileSwitch } from './ProfileSwitch'
import { useProfile } from './useProfile'

const WORK_ON: Me = {
  ...BOB,
  profiles: [
    { id: 1, position: 1, name: 'Personal', maxYellows: 2, enabled: true },
    { id: 7, position: 2, name: 'Clinic', maxYellows: 4, enabled: true },
  ],
}

function Active() {
  return <p>Active: {useProfile().active?.name}</p>
}

afterEach(() => clearActiveProfile())

describe('ProfileSwitch', () => {
  it('is hidden while Work is off', () => {
    renderWithProviders(<ProfileSwitch />)
    expect(screen.queryByRole('group', { name: 'Profile' })).not.toBeInTheDocument()
  })

  it('shows both profiles by name and switches with one tap', async () => {
    const { user } = renderWithProviders(<><ProfileSwitch /><Active /></>, { me: WORK_ON })
    const personal = screen.getByRole('button', { name: 'Personal' })
    const work = screen.getByRole('button', { name: 'Clinic' })
    expect(personal).toHaveAttribute('aria-pressed', 'true')
    expect(work).toHaveAttribute('aria-pressed', 'false')

    await user.click(work)
    expect(work).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Active: Clinic')).toBeInTheDocument()
  })
})
