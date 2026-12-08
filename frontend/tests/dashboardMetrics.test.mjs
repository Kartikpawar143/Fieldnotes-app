import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'

const source = await readFile(new URL('../src/lib/dashboardMetrics.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText
const metrics = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)

const at = (year, month, day, hour = 12) => new Date(year, month - 1, day, hour).toISOString()

test('local day keys keep late-night activity on the day the user saw', () => {
  assert.equal(metrics.localDayKey(new Date(2026, 0, 5, 23, 30)), '2026-01-05')
  assert.equal(metrics.localDayKey(new Date(2026, 0, 6, 0, 10)), '2026-01-06')
  assert.equal(metrics.localDayKey('not-a-date'), '')
})

test('daily series fills untouched days with zeroes', () => {
  const now = new Date(2026, 0, 15, 12)
  const points = metrics.buildDailySeries([at(2026, 1, 10), at(2026, 1, 10), at(2026, 1, 12)], 7, now)
  assert.equal(points.length, 7)
  assert.equal(points[0].key, '2026-01-09')
  assert.equal(points[6].key, '2026-01-15')
  assert.deepEqual(points.map((point) => point.count), [0, 2, 0, 1, 0, 0, 0])
})

test('streaks count consecutive days and expire when activity is stale', () => {
  const now = new Date(2026, 0, 15, 12)
  assert.deepEqual(metrics.computeStreaks([at(2026, 1, 10), at(2026, 1, 11), at(2026, 1, 12)], now), { current: 0, best: 3 })
  assert.deepEqual(metrics.computeStreaks([at(2026, 1, 13), at(2026, 1, 14), at(2026, 1, 15)], now), { current: 3, best: 3 })
  assert.deepEqual(metrics.computeStreaks([at(2026, 1, 14), at(2026, 1, 15), at(2026, 1, 15, 20)], now), { current: 2, best: 2 })
  assert.deepEqual(metrics.computeStreaks([], now), { current: 0, best: 0 })
})

test('granularity rolls daily buckets into weeks and calendar months', () => {
  const now = new Date(2026, 1, 3, 12)
  const points = metrics.buildDailySeries([at(2026, 1, 5), at(2026, 1, 6), at(2026, 1, 20), at(2026, 2, 2)], 60, now)

  const weekly = metrics.aggregateSeries(points, 'week')
  assert.equal(weekly.find((point) => point.key.startsWith('2026-01-04')).count, 2)
  assert.equal(weekly.find((point) => point.key.startsWith('2026-01-18')).count, 1)
  assert.equal(weekly.find((point) => point.key.startsWith('2026-02-01')).count, 1)

  const monthly = metrics.aggregateSeries(points, 'month')
  assert.equal(monthly.find((point) => point.label === 'Jan').count, 3)
  assert.equal(monthly.find((point) => point.label === 'Feb').count, 1)

  const daily = metrics.aggregateSeries(points, 'day')
  assert.equal(daily.length, points.length)
})

test('heatmap keeps a stable week grid, levels real counts, and marks future days', () => {
  const days = metrics.buildHeatmap([at(2026, 1, 15), at(2026, 1, 15), at(2026, 1, 16), at(2026, 1, 17), at(2026, 1, 17), at(2026, 1, 17), at(2026, 1, 17)], 4, new Date(2026, 0, 20, 12))
  assert.equal(days.length, 28)
  assert.equal(days[0].key, '2025-12-28')
  assert.equal(days.find((day) => day.key === '2026-01-15').count, 2)
  assert.equal(days.find((day) => day.key === '2026-01-15').level, 2)
  assert.equal(days.find((day) => day.key === '2026-01-17').level, 4)
  assert.equal(days.find((day) => day.key === '2026-01-21').future, true)
  assert.equal(days.find((day) => day.key === '2026-01-20').future, false)
})

test('average scores ignore unusable values and percentages clamp', () => {
  assert.equal(metrics.averageScore([80, 75, 91]), 82)
  assert.equal(metrics.averageScore([]), null)
  assert.equal(metrics.averageScore([80, Number.NaN, Number.POSITIVE_INFINITY]), 80)
  assert.equal(metrics.percentOf(5, 10), 50)
  assert.equal(metrics.percentOf(12, 10), 100)
  assert.equal(metrics.percentOf(5, 0), 0)
})
