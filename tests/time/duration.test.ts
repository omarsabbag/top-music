import { describe, expect, test } from 'vitest'
import { formatDuration, parseDuration } from '../../src/lib/time/duration'

describe('parseDuration', () => {
  test('parses m:ss and mm:ss', () => {
    expect(parseDuration('4:12')).toBe(252)
    expect(parseDuration('12:00')).toBe(720)
    expect(parseDuration('0:59')).toBe(59)
    expect(parseDuration(' 3:30 ')).toBe(210)
  })
  test.each(['', 'abc', '5', '1:75', '-1:00', '1:5', '0:00', '00:00', null, undefined])('rejects %s', (s) => {
    expect(parseDuration(s as string | null | undefined)).toBeNull()
  })
})

describe('formatDuration', () => {
  test('formats seconds as m:ss', () => {
    expect(formatDuration(252)).toBe('4:12')
    expect(formatDuration(5)).toBe('0:05')
    expect(formatDuration(720)).toBe('12:00')
  })
})
