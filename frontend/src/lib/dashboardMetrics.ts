/** Pure dashboard maths. Kept free of DOM/React imports so it can be unit tested. */

export interface DailyPoint {
  key: string
  date: Date
  count: number
  shortLabel: string
  fullLabel: string
}

export interface Streaks {
  current: number
  best: number
}

export type Granularity = 'day' | 'week' | 'month'
export type HeatLevel = 0 | 1 | 2 | 3 | 4

export interface SeriesPoint {
  key: string
  label: string
  fullLabel: string
  count: number
  date: Date
}

export interface HeatmapDay {
  key: string
  date: Date
  count: number
  level: HeatLevel
  label: string
  future: boolean
}

const DAY_MS = 86_400_000
const weekdayFormatter = new Intl.DateTimeFormat('en', { weekday: 'short' })
const shortFormatter = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
const monthFormatter = new Intl.DateTimeFormat('en', { month: 'short' })
const longMonthFormatter = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' })
const fullFormatter = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })

/** Local calendar day, so a late-night session counts on the day the user saw. */
export function localDayKey(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function dayKeyToUtc(key: string): number {
  const [year, month, day] = key.split('-').map(Number)
  return Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1)
}

function dayDistance(from: string, to: string): number {
  return Math.round((dayKeyToUtc(to) - dayKeyToUtc(from)) / DAY_MS)
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/**
 * One bucket per day for the last `days` days (oldest first). Days without a
 * recorded event are kept as zeroes so the chart never implies missing spans.
 */
export function buildDailySeries(dates: string[], days: number, now = new Date()): DailyPoint[] {
  const range = Math.max(1, Math.floor(days))
  const counts = new Map<string, number>()
  for (const value of dates) {
    const key = localDayKey(value)
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const today = startOfLocalDay(now)
  const points: DailyPoint[] = []
  for (let offset = range - 1; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset)
    const key = localDayKey(date)
    points.push({
      key,
      date,
      count: counts.get(key) ?? 0,
      shortLabel: range <= 10 ? weekdayFormatter.format(date) : shortFormatter.format(date),
      fullLabel: fullFormatter.format(date),
    })
  }
  return points
}

/**
 * Consecutive recorded-activity days. `current` only counts when the latest
 * activity is today or yesterday; `best` is the longest run in the history.
 */
export function computeStreaks(dates: string[], now = new Date()): Streaks {
  const keys = [...new Set(dates.map(localDayKey).filter(Boolean))].sort()
  if (keys.length === 0) return { current: 0, best: 0 }

  let best = 1
  let run = 1
  for (let index = 1; index < keys.length; index += 1) {
    if (dayDistance(keys[index - 1]!, keys[index]!) === 1) run += 1
    else run = 1
    if (run > best) best = run
  }

  const today = localDayKey(now)
  const yesterday = localDayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
  const last = keys[keys.length - 1]!
  let current = 0
  if (last === today || last === yesterday) {
    current = 1
    for (let index = keys.length - 1; index > 0; index -= 1) {
      if (dayDistance(keys[index - 1]!, keys[index]!) === 1) current += 1
      else break
    }
  }

  return { current, best }
}

/** Rounded mean, or null when there is nothing reliable to average. */
export function averageScore(values: number[]): number | null {
  const valid = values.filter((value) => Number.isFinite(value))
  if (valid.length === 0) return null
  return Math.round(valid.reduce((sum, value) => sum + value, 0) / valid.length)
}

export function percentOf(part: number, total: number): number {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((part / total) * 100)))
}

/** Rolls daily buckets into weeks (Sunday start) or calendar months. */
export function aggregateSeries(points: DailyPoint[], granularity: Granularity): SeriesPoint[] {
  if (granularity === 'day') {
    return points.map((point) => ({ key: point.key, label: point.shortLabel, fullLabel: point.fullLabel, count: point.count, date: point.date }))
  }

  const buckets = new Map<string, { start: Date; count: number }>()
  for (const point of points) {
    const date = point.date
    const start = granularity === 'week'
      ? new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay())
      : new Date(date.getFullYear(), date.getMonth(), 1)
    const key = `${localDayKey(start)}-${granularity}`
    const bucket = buckets.get(key)
    if (bucket) bucket.count += point.count
    else buckets.set(key, { start, count: point.count })
  }

  return [...buckets.entries()].map(([key, bucket]) => ({
    key,
    label: granularity === 'week' ? shortFormatter.format(bucket.start) : monthFormatter.format(bucket.start),
    fullLabel: granularity === 'week' ? `Week of ${shortFormatter.format(bucket.start)}` : longMonthFormatter.format(bucket.start),
    count: bucket.count,
    date: bucket.start,
  }))
}

function heatLevel(count: number): HeatLevel {
  if (count <= 0) return 0
  if (count === 1) return 1
  if (count === 2) return 2
  if (count === 3) return 3
  return 4
}

/**
 * GitHub-style calendar of the last `weeks` weeks (Sunday-first columns).
 * Days after today are included for grid shape but marked as future.
 */
export function buildHeatmap(dates: string[], weeks: number, now = new Date()): HeatmapDay[] {
  const span = Math.max(1, Math.floor(weeks))
  const counts = new Map<string, number>()
  for (const value of dates) {
    const key = localDayKey(value)
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const today = startOfLocalDay(now)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() - (span - 1) * 7)
  const days: HeatmapDay[] = []
  for (let index = 0; index < span * 7; index += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
    const key = localDayKey(date)
    const count = counts.get(key) ?? 0
    const future = date.getTime() > today.getTime()
    days.push({
      key,
      date,
      count,
      level: future ? 0 : heatLevel(count),
      label: `${fullFormatter.format(date)} · ${count} recorded ${count === 1 ? 'event' : 'events'}`,
      future,
    })
  }
  return days
}
