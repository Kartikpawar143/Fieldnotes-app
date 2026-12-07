/**
 * Adapted from Codemure's ink-bleed-theme-changer (MIT).
 * Copyright (c) 2026 Codemure. See ./LICENSE.
 *
 * Full-document snapshots of the page in a given theme. The theme is applied to
 * html2canvas' cloned document, so the live page never flickers during pre-capture.
 */
import type { Snapshot, Theme } from './inkTypes'

const BACKGROUND: Record<Theme, string> = {
  light: '#f3f6f8',
  dark: '#0b0e12',
}

const isCoarsePointer = (): boolean => window.matchMedia('(pointer: coarse)').matches

/** Device-pixel ratio used for both snapshots and the overlay canvas. */
export function renderScale(): number {
  const cap = isCoarsePointer() ? 1.5 : 2
  return Math.min(window.devicePixelRatio || 1, cap)
}

/** Texture memory guard: a long Fieldnotes page must not allocate a giant RGBA texture. */
export function snapshotPixelBudget(): number {
  return isCoarsePointer() ? 3_500_000 : 8_000_000
}

export function documentSize(): { width: number; height: number } {
  const el = document.documentElement
  return { width: el.clientWidth, height: Math.max(el.scrollHeight, el.clientHeight) }
}

/**
 * Identifies the layout a snapshot depends on. Viewport height is deliberately
 * excluded (mobile URL-bar show/hide changes it without reflowing the document).
 */
export function layoutKey(scale: number): string {
  const { width, height } = documentSize()
  return `${width}x${height}@${scale}`
}

export async function capturePage(theme: Theme, scale: number, maxTextureSize: number, pixelBudget: number): Promise<Snapshot> {
  const t0 = performance.now()
  const key = layoutKey(scale)
  const { width, height } = documentSize()

  // Never exceed what the GPU can hold or the agreed texture budget.
  const safeScale = Math.max(0.1, Math.min(
    scale,
    maxTextureSize / Math.max(1, width),
    maxTextureSize / Math.max(1, height),
    Math.sqrt(pixelBudget / Math.max(1, width * height)),
  ))

  // Lazy-loaded: html2canvas is only needed once a snapshot is actually taken.
  const { default: html2canvas } = await import('html2canvas')
  const canvas = await html2canvas(document.body, {
    scale: safeScale,
    backgroundColor: BACKGROUND[theme],
    x: 0,
    y: 0,
    width,
    height,
    scrollX: 0,
    scrollY: 0,
    // The clone iframe renders without a scrollbar, so give it the live page's
    // scrollbar-less width; otherwise centred content shifts by half a scrollbar.
    windowWidth: width,
    windowHeight: document.documentElement.clientHeight,
    logging: false,
    useCORS: true,
    onclone: (doc) => {
      doc.documentElement.dataset.theme = theme
      doc.documentElement.style.colorScheme = theme
      // Transient UI (profile dropdown, auth modal) must not be baked into a
      // snapshot that outlives it. Visibility keeps the layout stable.
      doc.querySelectorAll<HTMLElement>('[data-ink-ignore]').forEach((el) => {
        el.style.visibility = 'hidden'
      })
    },
  })

  return { theme, canvas, scale: safeScale, key, ms: performance.now() - t0 }
}
