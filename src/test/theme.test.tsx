import { describe, it, expect, beforeEach } from 'vitest'
import { useThemeStore } from '../store/useThemeStore'

describe('NOCTURNE light/dark theme store', () => {
  beforeEach(() => {
    window.localStorage.clear()
    useThemeStore.getState().setTheme('light')
  })

  it('activates Atelier Daylight (light) theme on documentElement', () => {
    expect(useThemeStore.getState().theme).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.classList.contains('light')).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('toggles between light and dark themes and persists in localStorage', () => {
    useThemeStore.getState().toggleTheme()
    expect(useThemeStore.getState().theme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(window.localStorage.getItem('nocturne_theme')).toBe('dark')

    useThemeStore.getState().toggleTheme()
    expect(useThemeStore.getState().theme).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(window.localStorage.getItem('nocturne_theme')).toBe('light')
  })
})
