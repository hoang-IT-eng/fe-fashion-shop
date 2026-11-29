import { create } from 'zustand'

export type NocturneTheme = 'light' | 'dark'

const STORAGE_KEY = 'nocturne_theme'

export function readStoredTheme(): NocturneTheme {
  if (typeof window === 'undefined') return 'light'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    /* ignore storage errors */
  }
  return 'light'
}

export function applyThemeToDocument(theme: NocturneTheme): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.theme = theme
  root.classList.toggle('dark', theme === 'dark')
  root.classList.toggle('light', theme === 'light')
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) {
    meta.content = theme === 'light' ? '#f6f2ea' : '#0b0908'
  }
}

interface ThemeState {
  theme: NocturneTheme
  setTheme: (theme: NocturneTheme) => void
  toggleTheme: () => void
}

const initialTheme = readStoredTheme()
applyThemeToDocument(initialTheme)

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: initialTheme,
  setTheme: (theme: NocturneTheme) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      /* ignore */
    }
    applyThemeToDocument(theme)
    set({ theme })
  },
  toggleTheme: () => {
    const next: NocturneTheme = get().theme === 'light' ? 'dark' : 'light'
    get().setTheme(next)
  },
}))
