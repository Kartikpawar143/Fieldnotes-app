import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '../../lib/usePrefersReducedMotion'
import { AnimatedNumber } from './AnimatedNumber'

interface PerformanceGaugeProps {
  value: number
  attempts: number
}

const RADIUS = 54
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const TARGET = 80

export function PerformanceGauge({ value, attempts }: PerformanceGaugeProps) {
  const reduced = usePrefersReducedMotion()
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (reduced) {
      setArmed(true)
      return
    }
    const frame = requestAnimationFrame(() => setArmed(true))
    return () => cancelAnimationFrame(frame)
  }, [reduced])

  const shownValue = armed ? value : 0
  const offset = CIRCUMFERENCE * (1 - shownValue / 100)
  const targetAngle = (-90 + (TARGET / 100) * 360) * (Math.PI / 180)
  const targetX1 = 70 + Math.cos(targetAngle) * (RADIUS - 7)
  const targetY1 = 70 + Math.sin(targetAngle) * (RADIUS - 7)
  const targetX2 = 70 + Math.cos(targetAngle) * (RADIUS + 6)
  const targetY2 = 70 + Math.sin(targetAngle) * (RADIUS + 6)
  const tone = value >= TARGET ? 'is-strong' : value >= 50 ? 'is-mid' : 'is-low'

  return <div className={`db-gauge ${tone}`}>
    <div className="db-gauge-visual">
      <svg viewBox="0 0 140 140" role="img" aria-label={`Average practice score ${value} percent across ${attempts} completed ${attempts === 1 ? 'attempt' : 'attempts'}. Target ${TARGET} percent.`}>
        <circle className="db-gauge-track" cx="70" cy="70" r={RADIUS} />
        <circle
          className="db-gauge-fill"
          cx="70"
          cy="70"
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          transform="rotate(-90 70 70)"
        />
        <line className="db-gauge-target" x1={targetX1} y1={targetY1} x2={targetX2} y2={targetY2} />
      </svg>
      <div className="db-gauge-center" aria-hidden="true">
        <strong><AnimatedNumber value={value} /><small>%</small></strong>
        <span>AVG SCORE</span>
      </div>
    </div>
    <div className="db-gauge-meta">
      <span><b>{attempts}</b> {attempts === 1 ? 'attempt' : 'attempts'}</span>
      <span className="db-gauge-target-label">Target {TARGET}%</span>
    </div>
  </div>
}
