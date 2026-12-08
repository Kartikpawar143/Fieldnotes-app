import { InkTransition } from './inkTransition'
import type { Point, Theme, ThemeInkAdapter } from './inkTypes'
import './ink.css'

export { inkOrigin } from './inkOrigin'

export interface ThemeInkController {
  transitionTo(theme: Theme, point?: Point): void
  toggle(point?: Point): void
  invalidate(delay?: number): void
  destroy(): void
  readonly isWebGL: boolean
}

const CANVAS_ID = 'fieldnotes-ink-canvas'

/**
 * Creates the single reusable ink overlay for the app. The canvas lives for the
 * lifetime of the ThemeProvider and is never re-created per toggle.
 */
export function createThemeInkController(adapter: ThemeInkAdapter, opts: { webgl?: boolean } = {}): ThemeInkController {
  document.getElementById(CANVAS_ID)?.remove()
  const canvas = document.createElement('canvas')
  canvas.id = CANVAS_ID
  canvas.className = 'fieldnotes-ink-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.setAttribute('data-html2canvas-ignore', '')
  document.body.append(canvas)

  const transition = new InkTransition(canvas, adapter, opts)
  return {
    transitionTo: (theme, point) => transition.transitionTo(theme, point),
    toggle: (point) => transition.toggle(point),
    invalidate: (delay) => transition.invalidate(delay),
    destroy: () => transition.destroy(),
    get isWebGL() {
      return transition.isWebGL
    },
  }
}
