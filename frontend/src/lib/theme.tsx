import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

export type Theme = 'dark' | 'light'

const THEME_STORAGE_KEY = 'fieldnotes.theme.v1'
const THEME_META_COLORS: Record<Theme, string> = {
  dark: '#0b0e12',
  light: '#f3f6f8',
}

interface ThemeContextValue {
  theme: Theme
  setTheme: (next: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function readSavedTheme(): Theme | null {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    return null
  }
}

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.theme
    if (attr === 'light' || attr === 'dark') return attr
  }
  return readSavedTheme() ?? 'dark'
}

let themeTransitionTimer: number | undefined

function applyThemeToDocument(theme: Theme, animate: boolean) {
  const root = document.documentElement

  if (themeTransitionTimer !== undefined) {
    window.clearTimeout(themeTransitionTimer)
    themeTransitionTimer = undefined
  }

  if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.dataset.themeTransition = 'true'
    themeTransitionTimer = window.setTimeout(() => {
      delete root.dataset.themeTransition
      themeTransitionTimer = undefined
    }, 360)
  } else {
    delete root.dataset.themeTransition
  }

  root.dataset.theme = theme
  root.style.colorScheme = theme

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_META_COLORS[theme])
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    applyThemeToDocument(theme, false)
  }, [])

  const setTheme = useCallback((next: Theme) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      /* Keep the theme for this session if storage is blocked. */
    }
    setThemeState(next)
    applyThemeToDocument(next, true)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [setTheme, theme])

  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider')
  return context
}
