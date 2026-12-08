import { useEffect, useRef, useState } from 'react'

/**
 * Returns true for a short window right after `saved` flips on, so a save can
 * play a completion animation without animating on every render.
 */
export function useSavedPulse(saved: boolean, duration = 520): boolean {
  const [pulsing, setPulsing] = useState(false)
  const previous = useRef(saved)

  useEffect(() => {
    if (saved && !previous.current) {
      previous.current = saved
      setPulsing(true)
      const timer = window.setTimeout(() => setPulsing(false), duration)
      return () => window.clearTimeout(timer)
    }
    previous.current = saved
    if (!saved) setPulsing(false)
  }, [saved, duration])

  return pulsing
}
