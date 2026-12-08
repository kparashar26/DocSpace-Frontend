import { describe, expect, it } from 'vitest'
import { dayGroup, formatSize, greeting, initials } from './format'

describe('format helpers', () => {
  it('formats sizes', () => {
    expect(formatSize(500)).toBe('500 B')
    expect(formatSize(2048)).toBe('2.0 KB')
    expect(formatSize(5 * 1024 * 1024)).toBe('5.0 MB')
  })

  it('builds initials', () => {
    expect(initials('John Doe')).toBe('JD')
    expect(initials('madonna')).toBe('M')
    expect(initials('  ')).toBe('?')
  })

  it('greets by time of day', () => {
    expect(greeting(new Date('2026-01-01T08:00:00'))).toBe('Good morning')
    expect(greeting(new Date('2026-01-01T14:00:00'))).toBe('Good afternoon')
    expect(greeting(new Date('2026-01-01T21:00:00'))).toBe('Good evening')
  })

  it('groups chat dates', () => {
    const now = new Date('2026-12-03T12:00:00').getTime()
    expect(dayGroup(new Date('2026-12-03T09:00:00').getTime(), now)).toBe('Today')
    expect(dayGroup(new Date('2026-12-02T09:00:00').getTime(), now)).toBe('Yesterday')
    expect(dayGroup(new Date('2026-11-30T09:00:00').getTime(), now)).toBe('Previous 7 days')
    expect(dayGroup(new Date('2026-11-01T09:00:00').getTime(), now)).toBe('Older')
  })
})
