import { describe, expect, it } from 'vitest'
import { calculateCompletion, getCurrentWeek, getSuggestedDay } from './progress'

describe('progress domain', () => {
  it('calculates completion as a rounded percentage', () => {
    expect(calculateCompletion(['a', 'b', 'c'], new Set(['a', 'c']))).toBe(67)
  })

  it('returns zero for an empty task list', () => {
    expect(calculateCompletion([], new Set())).toBe(0)
  })

  it('clamps the current week between 1 and 12', () => {
    expect(getCurrentWeek('2026-07-01', new Date(2026, 6, 1, 12))).toBe(1)
    expect(getCurrentWeek('2026-07-01', new Date(2026, 6, 15, 12))).toBe(3)
    expect(getCurrentWeek('2026-07-01', new Date(2027, 0, 1, 12))).toBe(12)
  })

  it('maps each seven-day cycle to six study days and one review day', () => {
    expect(getSuggestedDay('2026-07-01', new Date(2026, 6, 1, 12))).toBe(1)
    expect(getSuggestedDay('2026-07-01', new Date(2026, 6, 6, 12))).toBe(6)
    expect(getSuggestedDay('2026-07-01', new Date(2026, 6, 7, 12))).toBe(null)
  })
})
