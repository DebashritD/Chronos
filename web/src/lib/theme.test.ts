import { afterEach, describe, expect, it } from 'vitest'
import { applyTheme, readThemePref, resolveTheme, saveThemePref } from './theme'

describe('theme', () => {
  afterEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    document.head.innerHTML = ''
  })

  it('System follows the phone; Light and Dark override it', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('saves the choice on the device and reads back System for anything else', () => {
    expect(readThemePref()).toBe('system')
    saveThemePref('dark')
    expect(readThemePref()).toBe('dark')
    localStorage.setItem('theme', 'purple')
    expect(readThemePref()).toBe('system')
  })

  it('sets the page theme and the status-bar colour', () => {
    document.head.innerHTML = '<meta name="theme-color" content="#2c2a27">'
    applyTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content', '#0e0d0b')
    applyTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content', '#2c2a27')
  })
})
