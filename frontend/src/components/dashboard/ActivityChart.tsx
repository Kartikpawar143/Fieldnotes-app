import { useMemo, useState } from 'react'
import type { SeriesPoint } from '../../lib/dashboardMetrics'

interface ActivityChartProps {
  points: SeriesPoint[]
  rangeKey: string
}

const WIDTH = 720
const HEIGHT = 240
const PAD_X = 38
const PAD_TOP = 18
const PAD_BOTTOM = 30

function labelIndexes(length: number, wanted: number): number[] {
  if (length <= wanted) return Array.from({ length }, (_, index) => index)
  const step = (length - 1) / (wanted - 1)
  return [...new Set(Array.from({ length: wanted }, (_, index) => Math.round(index * step)))]
}

export function ActivityChart({ points, rangeKey }: ActivityChartProps) {
  const [active, setActive] = useState<number | null>(null)

  const model = useMemo(() => {
    const max = Math.max(1, ...points.map((point) => point.count))
    const innerW = WIDTH - PAD_X * 2
    const innerH = HEIGHT - PAD_TOP - PAD_BOTTOM
    const x = (index: number) => points.length <= 1 ? WIDTH / 2 : PAD_X + (index / (points.length - 1)) * innerW
    const y = (value: number) => PAD_TOP + innerH - (value / max) * innerH
    const line = points.map((point, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(point.count).toFixed(1)}`).join(' ')
    const area = `${line} L ${x(points.length - 1).toFixed(1)},${PAD_TOP + innerH} L ${x(0).toFixed(1)},${PAD_TOP + innerH} Z`
    const total = points.reduce((sum, point) => sum + point.count, 0)
    const ticks = [...new Set(max <= 2 ? Array.from({ length: max + 1 }, (_, index) => index) : [0, Math.ceil(max / 2), max])]
    return { max, ticks, innerH, x, y, line, area, total }
  }, [points])

  const activePoint = active !== null ? points[active] : null
  const activeX = active !== null ? model.x(active) : 0
  const activeY = activePoint ? model.y(activePoint.count) : 0

  return <div className="db-chart-wrap">
    <div className="db-chart-plot" onMouseLeave={() => setActive(null)}>
      <svg key={rangeKey} className="db-chart-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="db-activity-gradient" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" className="db-chart-stop-top" />
            <stop offset="1" className="db-chart-stop-bottom" />
          </linearGradient>
        </defs>

        {model.ticks.map((value) => {
          const y = model.y(value)
          return <g key={value}>
            <line className="db-chart-grid" x1={PAD_X} x2={WIDTH - PAD_X} y1={y} y2={y} />
            <text className="db-chart-axis db-chart-axis-y" x={PAD_X - 8} y={y + 3} textAnchor="end">{value}</text>
          </g>
        })}

        <path className="db-chart-area" d={model.area} />
        <path className="db-chart-line" d={model.line} pathLength={1} vectorEffect="non-scaling-stroke" />

        {points.map((point, index) => point.count > 0 && <circle
          key={point.key}
          className="db-chart-dot"
          cx={model.x(index)}
          cy={model.y(point.count)}
          r={3.2}
          style={{ animationDelay: `${Math.min(index * 18, 360)}ms` }}
        />)}

        {points.map((point, index) => <circle
          key={`hit-${point.key}`}
          className="db-chart-hit"
          cx={model.x(index)}
          cy={model.y(point.count)}
          r={14}
          onMouseEnter={() => setActive(index)}
          onMouseLeave={() => setActive(null)}
        />)}

        {labelIndexes(points.length, 6).map((index) => <text
          key={points[index]!.key}
          className="db-chart-axis db-chart-axis-x"
          x={model.x(index)}
          y={HEIGHT - 8}
          textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}
        >{points[index]!.label}</text>)}
      </svg>

      {activePoint && <div
        className="db-chart-tooltip"
        style={{ left: `${(activeX / WIDTH) * 100}%`, top: `${(activeY / HEIGHT) * 100}%` }}
        role="presentation"
      >
        <span>{activePoint.fullLabel}</span>
        <b>{activePoint.count} {activePoint.count === 1 ? 'recorded event' : 'recorded events'}</b>
      </div>}
    </div>

    <div className="sr-only">
      <p>Learning activity over the last {points.length} days: {model.total} recorded events.</p>
      <ul>{points.filter((point) => point.count > 0).map((point) => <li key={point.key}>{point.fullLabel}: {point.count} recorded events</li>)}</ul>
    </div>
  </div>
}
