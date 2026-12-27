import { describe, it, expect } from 'vitest'
import { computeCPM } from '../src/utils/cpm'
import { runMonteCarloForecast } from '../src/utils/monteCarlo'
import { computeCrashPlan } from '../src/utils/crashSchedule'
import type { Task } from '../src/types'

// Netzplan: A(3) -> B(4) -> D(2); A -> C(2) -> D. Kritischer Pfad A, B, D mit 9 Tagen, C hat 2 Tage Puffer.
const diamond: Task[] = [
  { id: 'A', name: 'A', duration: 3, dependencies: [] },
  { id: 'B', name: 'B', duration: 4, dependencies: ['A'] },
  { id: 'C', name: 'C', duration: 2, dependencies: ['A'] },
  { id: 'D', name: 'D', duration: 2, dependencies: ['B', 'C'] },
]

describe('Kritischer Pfad', () => {
  it('berechnet Dauer und Pfad', () => {
    const r = computeCPM(diamond)
    expect(r.hasCycle).toBe(false)
    expect(r.projectDuration).toBe(9)
    expect([...r.criticalPath].sort()).toEqual(['A', 'B', 'D'])
  })
  it('berechnet Puffer und Termine', () => {
    const r = computeCPM(diamond).results
    expect(r.C.float).toBe(2)
    expect(r.C.critical).toBe(false)
    expect(r.B.es).toBe(3)
    expect(r.D.ef).toBe(9)
  })
  it('erkennt Zyklen', () => {
    const cyc: Task[] = [
      { id: 'A', name: 'A', duration: 1, dependencies: ['B'] },
      { id: 'B', name: 'B', duration: 1, dependencies: ['A'] },
    ]
    expect(computeCPM(cyc).hasCycle).toBe(true)
  })
})

describe('Monte Carlo Prognose', () => {
  it('liefert geordnete Perzentile um den deterministischen Wert', () => {
    const f = runMonteCarloForecast(diamond, 1500)!
    expect(f.deterministicDays).toBe(9)
    expect(f.p50).toBeLessThanOrEqual(f.p80)
    expect(f.p80).toBeLessThanOrEqual(f.p95)
    expect(f.min).toBeLessThanOrEqual(f.p50)
    expect(f.max).toBeGreaterThanOrEqual(f.p95)
    expect(f.min).toBeGreaterThanOrEqual(9 * 0.8 - 1)
    expect(f.max).toBeLessThanOrEqual(9 * 1.3 + 1)
    expect(f.histogram.reduce((s, h) => s + h.count, 0)).toBe(1500)
  })
  it('gibt bei leerer Liste null zurück', () => {
    expect(runMonteCarloForecast([])).toBeNull()
  })
})

describe('Beschleunigungsplan', () => {
  it('verkürzt entlang des kritischen Pfads', () => {
    const p = computeCrashPlan(diamond, 8)!
    expect(p.startingDuration).toBe(9)
    expect(p.achievable).toBe(true)
    expect(p.achievedDuration).toBeLessThanOrEqual(8)
    expect(p.steps.length).toBeGreaterThan(0)
  })
  it('meldet ein unerreichbares Ziel', () => {
    expect(computeCrashPlan(diamond, 1)!.achievable).toBe(false)
  })
})

it('a moved task pushes its successors and stays critical', () => {
  const tasks = [
    { id: 'a', name: 'A', duration: 3, dependencies: [] },
    { id: 'b', name: 'B', duration: 2, dependencies: ['a'], lag: 4 },
  ]
  const r = computeCPM(tasks)
  expect(r.projectDuration).toBe(9)
  expect(r.results.b.es).toBe(7)
  expect(r.results.a.float).toBe(0)
  expect(r.criticalPath).toEqual(['a', 'b'])
})
