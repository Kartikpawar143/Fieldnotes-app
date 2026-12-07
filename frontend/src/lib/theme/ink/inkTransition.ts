/**
 * Adapted from Codemure's ink-bleed-theme-changer (MIT).
 * Copyright (c) 2026 Codemure. See ./LICENSE.
 *
 * Orchestrates a WebGL2 ink spread between the current and next Fieldnotes theme:
 *  1. keeps fresh snapshots of both themes on the GPU
 *  2. on toggle, covers the page with the "from" image, flips the live DOM underneath,
 *     spreads the ink, then fades the overlay onto the already-flipped page
 *  3. if toggled mid-spread, freezes the frame on screen and spreads the next ink over it
 *  4. falls back to Fieldnotes' CSS colour transition without WebGL2 or with reduced motion
 */
import gsap from 'gsap'
import { capturePage, layoutKey, renderScale, snapshotPixelBudget } from './inkCapture'
import { inkParams, SPREAD } from './inkParams'
import { InkRenderer } from './inkRenderer'
import type { InkFrame, Point, Theme, ThemeInkAdapter } from './inkTypes'

const EASE = 'power3.out'
const FADE_OUT = 0.15
const RESIZE_DEBOUNCE_MS = 450

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

type ActiveFrame = Omit<InkFrame, 'progress' | 'radius' | 'time' | 'cleanup'>

export class InkTransition {
  private readonly renderer: InkRenderer | null
  private readonly adapter: ThemeInkAdapter
  private readonly canvas: HTMLCanvasElement
  private readonly state = { progress: 0, time: 0 }
  private tween: gsap.core.Tween | null = null
  private fade: gsap.core.Tween | null = null
  private frame: ActiveFrame | null = null

  private captureGen = 0
  private capturing = false
  private captureQueued = false
  private resizeTimer = 0
  private idleHandle: number | null = null
  private layoutEpoch = 0
  private disposed = false

  constructor(canvas: HTMLCanvasElement, adapter: ThemeInkAdapter, opts: { webgl?: boolean } = {}) {
    this.canvas = canvas
    this.adapter = adapter
    this.renderer = opts.webgl === false ? null : InkRenderer.create(canvas)

    if (!this.renderer) {
      document.documentElement.dataset.ink = 'css'
      return
    }
    document.documentElement.dataset.ink = 'webgl'

    this.renderer.resize(renderScale())
    this.renderer.watchContext(
      () => this.cancel(),
      () => this.invalidate(0),
    )

    window.addEventListener('resize', this.handleResize)
    reducedMotion.addEventListener('change', this.handleMotionChange)
    void document.fonts.ready.then(() => { if (!this.disposed) this.scheduleCapture(0) })
  }

  get isWebGL(): boolean {
    return this.renderer !== null
  }

  get isAnimating(): boolean {
    return this.frame !== null
  }

  /** Spreads `to` from `point` (viewport CSS px). Falls back to the CSS transition. */
  transitionTo(to: Theme, point?: Point, seed?: InkFrame['seed']): void {
    if (this.disposed) return
    const current = this.adapter.getTheme()
    if (to === current && this.frame === null) return

    const renderer = this.renderer
    const scale = renderScale()
    const key = this.snapshotKey(scale)
    const interrupting = this.frame !== null

    const canAnimate =
      renderer !== null &&
      !renderer.isLost &&
      !reducedMotion.matches &&
      renderer.hasValid(to, key) &&
      (interrupting || renderer.hasValid(current, key))

    if (!canAnimate || !renderer) {
      this.cancel()
      this.crossFade(to)
      if (renderer && !reducedMotion.matches) this.scheduleCapture(0)
      return
    }

    // Interrupted: freeze exactly what is on screen and spread the new ink over it.
    let from: InkFrame['from'] = current
    if (interrupting) {
      this.tween?.kill()
      this.fade?.kill()
      this.tween = this.fade = null
      renderer.resize(scale)
      const frozen = this.currentFrame()
      from = frozen && renderer.freeze(frozen) ? 'composite' : current
    }

    const center = point ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    const maxDist = farthestCorner(center)
    const frameSeed = seed ?? randomSeed()
    this.frame = { from, to, center, maxDist, seed: frameSeed }
    this.state.progress = 0
    this.state.time = 0

    renderer.resize(scale)
    this.draw()
    // Same task: the overlay (showing "from") and the flipped DOM hit the screen together.
    gsap.set(renderer.canvas, { opacity: 1 })
    renderer.canvas.classList.add('is-active')
    this.adapter.applyTheme(to, false)

    this.tween = gsap.to(this.state, {
      progress: 1,
      duration: inkParams.duration,
      ease: EASE,
      onUpdate: () => {
        this.state.time = this.tween?.time() ?? 0
        this.draw()
      },
      onComplete: () => this.finish(),
    })
  }

  /** Toggle helper kept for the existing ThemeProvider API. */
  toggle(point?: Point): void {
    this.transitionTo(this.adapter.getTheme() === 'dark' ? 'light' : 'dark', point)
  }

  /** Marks snapshots stale (route/content change) and schedules a fresh capture. */
  invalidate(delay = 0): void {
    if (this.disposed) return
    this.layoutEpoch += 1
    this.renderer?.clearSnapshots()
    this.scheduleCapture(delay)
  }

  scheduleCapture(delay: number): void {
    if (this.disposed || !this.renderer || reducedMotion.matches) return
    window.clearTimeout(this.resizeTimer)
    if (this.idleHandle !== null) {
      window.cancelIdleCallback(this.idleHandle)
      this.idleHandle = null
    }
    this.resizeTimer = window.setTimeout(() => {
      const run = () => {
        this.idleHandle = null
        void this.captureAll()
      }
      // Snapshotting is main-thread work: start it only when the browser is
      // otherwise idle so it does not compete with the page's own animations.
      if (typeof window.requestIdleCallback === 'function') {
        this.idleHandle = window.requestIdleCallback(run, { timeout: 2000 })
      } else {
        run()
      }
    }, delay)
  }

  destroy(): void {
    if (this.disposed) return
    this.disposed = true
    window.clearTimeout(this.resizeTimer)
    if (this.idleHandle !== null) {
      window.cancelIdleCallback(this.idleHandle)
      this.idleHandle = null
    }
    window.removeEventListener('resize', this.handleResize)
    reducedMotion.removeEventListener('change', this.handleMotionChange)
    this.tween?.kill()
    this.fade?.kill()
    this.tween = this.fade = null
    this.frame = null
    this.captureGen += 1
    this.renderer?.dispose()
    this.canvas.remove()
    delete document.documentElement.dataset.ink
  }

  private handleResize = (): void => {
    if (this.disposed) return
    this.renderer?.resize(renderScale())
    if (this.frame) this.draw()
    this.invalidate(RESIZE_DEBOUNCE_MS)
  }

  private handleMotionChange = (): void => {
    if (!reducedMotion.matches) this.invalidate(0)
  }

  private snapshotKey(scale: number): string {
    return `${layoutKey(scale)}#${this.layoutEpoch}`
  }

  private currentFrame(): InkFrame | null {
    if (!this.frame) return null
    const { progress, time } = this.state
    const { maxDist } = this.frame
    const linear = Math.min(1, time / inkParams.duration)
    const ramp = Math.max(0, (linear - SPREAD.cleanupFrom) / (1 - SPREAD.cleanupFrom))
    // The second term only acts in the last ~3%: a guarantee for unlucky seeds so
    // the final frame is exactly the "to" snapshot before the fade.
    const cleanup =
      ramp ** SPREAD.cleanupPow * maxDist * SPREAD.cleanupReach + Math.max(0, (linear - 0.97) / 0.03) * maxDist
    return { ...this.frame, progress, time, radius: progress * maxDist * SPREAD.growth, cleanup }
  }

  private draw(): void {
    const frame = this.currentFrame()
    if (this.renderer && frame) this.renderer.draw(frame)
  }

  private finish(): void {
    const canvas = this.renderer?.canvas
    this.tween = null
    if (!canvas) return
    this.fade = gsap.to(canvas, {
      opacity: 0,
      duration: FADE_OUT,
      ease: 'none',
      onComplete: () => this.hide(),
    })
  }

  private hide(): void {
    this.fade = null
    this.frame = null
    this.renderer?.canvas.classList.remove('is-active')
    if (this.captureQueued) this.scheduleCapture(0)
  }

  private cancel(): void {
    if (!this.frame) return
    this.tween?.kill()
    this.fade?.kill()
    this.tween = null
    this.hide()
  }

  /** Plain CSS colour transition (no WebGL2, reduced motion, or snapshots not ready). */
  private crossFade(to: Theme): void {
    this.adapter.applyTheme(to, !reducedMotion.matches)
  }

  private async captureAll(): Promise<void> {
    const renderer = this.renderer
    if (!renderer || renderer.isLost || reducedMotion.matches || this.disposed) return

    // Capturing blocks the main thread; never do it mid-animation.
    if (this.capturing || this.frame) {
      this.captureQueued = true
      return
    }
    // The startup loader is not the page a snapshot should represent.
    if (document.querySelector('.startup-loader')) {
      this.captureQueued = true
      this.scheduleCapture(800)
      return
    }

    const scale = renderScale()
    const key = this.snapshotKey(scale)
    const current = this.adapter.getTheme()
    const themes = ([current, current === 'dark' ? 'light' : 'dark'] as Theme[]).filter((theme) => !renderer.hasValid(theme, key))
    this.captureQueued = false
    if (themes.length === 0) return

    const gen = ++this.captureGen
    const epoch = this.layoutEpoch
    this.capturing = true
    try {
      for (const [index, theme] of themes.entries()) {
        const snap = await capturePage(theme, scale, renderer.maxTextureSize, snapshotPixelBudget())
        if (gen !== this.captureGen || this.disposed) return
        // The capture only knows the layout key; the epoch guards SPA content
        // changes that keep the same document size.
        if (snap.key !== layoutKey(renderScale()) || epoch !== this.layoutEpoch) {
          this.captureQueued = true
          break
        }
        renderer.upload({ ...snap, key: `${snap.key}#${epoch}` })
        // A toggle started while capturing: stop wasting main-thread time.
        if (this.frame) {
          this.captureQueued = true
          break
        }
        // Yield between the two captures so input and rendering can breathe.
        if (index < themes.length - 1) await new Promise((resolve) => window.setTimeout(resolve, 180))
      }
    } catch (err) {
      console.error('[ink] capture failed', err)
    } finally {
      this.capturing = false
    }
    if (this.captureQueued) this.scheduleCapture(RESIZE_DEBOUNCE_MS)
  }
}

function farthestCorner(point: Point): number {
  const w = document.documentElement.clientWidth
  const h = document.documentElement.clientHeight
  return Math.max(Math.hypot(point.x, point.y), Math.hypot(w - point.x, point.y), Math.hypot(point.x, h - point.y), Math.hypot(w - point.x, h - point.y)) + 4
}

function randomSeed(): InkFrame['seed'] {
  return { x: Math.random() * 64 - 32, y: Math.random() * 64 - 32, angle: Math.random() * Math.PI * 2 }
}
