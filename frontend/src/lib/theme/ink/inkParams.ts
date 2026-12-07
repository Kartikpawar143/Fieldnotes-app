import type { Theme } from './inkTypes'

/** Live-tunable look of the ink (kept as one object for easy art-direction tweaks). */
export interface InkParams {
  /** Seconds for the spread (before the short fade). */
  duration: number
  /** Tendril reach multiplier, 0 = clean blob. */
  tendril: number
  /** Noise frequency multiplier: lower = bigger, lazier shapes. */
  noiseScale: number
  /** Frontier half-width in CSS px. */
  softness: number
  /** Speed at which the shape evolves during the spread. */
  drift: number
}

export const inkParams: InkParams = {
  duration: 1.25,
  tendril: 1,
  noiseScale: 1,
  softness: 1.4,
  drift: 1,
}

/** Pigment colour pooled at the frontier, keyed by the theme being revealed. */
export const RIM_COLOR: Record<Theme, [number, number, number]> = {
  dark: [0.012, 0.018, 0.024],
  light: [1, 0.996, 0.985],
}

/**
 * Spread shape over time. `growth`: base radius at progress 1 relative to the farthest
 * corner. `cleanupFrom`: fraction of the duration after which a uniform extra reach
 * slowly eats whatever the noise left behind, so the page is fully covered at the end.
 */
export const SPREAD = { growth: 0.7, cleanupFrom: 0.45, cleanupReach: 0.4, cleanupPow: 2 }
