import type { Point } from './inkTypes'

interface ClickLike {
  clientX: number
  clientY: number
  detail?: number
}

/**
 * Pointer clicks spread from the real cursor. Keyboard activation (detail 0)
 * spreads from the centre of the focused control. Programmatic callers pass
 * nothing, and the transition falls back to the viewport centre.
 */
export function inkOrigin(event: ClickLike, element: Element | null): Point {
  if ((event.detail ?? 0) === 0 || (event.clientX === 0 && event.clientY === 0)) {
    const rect = element?.getBoundingClientRect()
    if (rect) return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }
  return { x: event.clientX, y: event.clientY }
}
