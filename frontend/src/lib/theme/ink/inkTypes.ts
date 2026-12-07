export type Theme = 'light' | 'dark'

export interface Point {
  x: number
  y: number
}

export interface Snapshot {
  theme: Theme
  canvas: HTMLCanvasElement
  /** Texture pixels per CSS pixel. */
  scale: number
  /** Layout this snapshot is valid for. */
  key: string
  ms: number
}

/** What the ink spreads over: a theme snapshot, or the frozen mid-transition frame. */
export type InkSource = Theme | 'composite'

export interface InkFrame {
  from: InkSource
  to: Theme
  /** Click point, CSS px relative to the viewport. */
  center: Point
  /** Eased 0..1. */
  progress: number
  /** Base radius, CSS px. */
  radius: number
  /** Uniform extra reach used to finish off lagging corners, CSS px. */
  cleanup: number
  /** Distance from the click to the farthest viewport corner, CSS px. */
  maxDist: number
  /** Seconds since the click. */
  time: number
  /** Per-click randomness. */
  seed: { x: number; y: number; angle: number }
}

/** Bridge between the ink renderer and the single existing Fieldnotes theme state. */
export interface ThemeInkAdapter {
  getTheme(): Theme
  /** Applies a theme to the live app. `animate` is false while the ink overlay is visible. */
  applyTheme(theme: Theme, animate: boolean): void
}
