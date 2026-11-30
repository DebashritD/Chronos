import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageLoading } from './PageLoading'

describe('PageLoading', () => {
  it('shows placeholder rows the shape of the page instead of a bare line', () => {
    const { container } = render(<PageLoading rows={4} />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
    expect(container.querySelectorAll('[data-skeleton]')).toHaveLength(4)
  })

  it('says what to do when offline', () => {
    render(<PageLoading offline="Connect to load this week." />)
    expect(screen.getByText('Connect to load this week.')).toBeInTheDocument()
  })
})
