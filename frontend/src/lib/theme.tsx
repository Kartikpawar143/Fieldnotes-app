import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createThemeInkController, type ThemeInkController } from './theme/ink/themeAnimation'
import type { Point } from './theme/ink/inkTypes'

export type Theme = 'dark' | 'light'

const THEME_STORAGE_KEY = 'fieldnotes.theme.v1'
const THEME_META_COLORS: Record<Theme, string> = {
  dark: '#0b0e12',
  light: '#f3f6f8',
}

interface ThemeContextValue {
  theme: Theme
  setTheme: (next: Theme, origin?: Point) => void
  toggleTheme: (origin?: Point) => void
  /** Re-captures the ink snapshots after a route or layout change. */
  refreshThemeSnapshots: (delayMs?: number) => void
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

function currentDocumentTheme(): Theme {
  if (typeof document === 'undefined') return 'dark'
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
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
  const inkRef = useRef<ThemeInkController | null>(null)

  useEffect(() => {
    applyThemeToDocument(theme, false)
    // The initial application must run once; later changes go through commitTheme.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const commitTheme = useCallback((next: Theme, animate: boolean) => {
    setThemeState(next)
    applyThemeToDocument(next, animate)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      /* Keep the theme for this session if storage is blocked. */
    }
  }, [])

  useEffect(() => {
    const controller = createThemeInkController({
      getTheme: currentDocumentTheme,
      applyTheme: (next, animate) => commitTheme(next, animate),
    })
    inkRef.current = controller

    return () => {
      controller.destroy()
      inkRef.current = null
    }
  }, [commitTheme])

  const setTheme = useCallback((next: Theme, origin?: Point) => {
    if (inkRef.current) inkRef.current.transitionTo(next, origin)
    else commitTheme(next, true)
  }, [commitTheme])

  const toggleTheme = useCallback((origin?: Point) => {
    if (inkRef.current) inkRef.current.toggle(origin)
    else commitTheme(currentDocumentTheme() === 'dark' ? 'light' : 'dark', true)
  }, [commitTheme])

  const refreshThemeSnapshots = useCallback((delayMs = 0) => {
    inkRef.current?.invalidate(delayMs)
  }, [])

  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, refreshThemeSnapshots }}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider')
  return context
}
