import { describe, expect, test } from 'vitest'
import { formatDuration, formatHoursMinutes, parseDuration } from '../../src/lib/time/duration'

describe('parseDuration', () => {
  test('parses m:ss and mm:ss', () => {
    expect(parseDuration('4:12')).toBe(252)
    expect(parseDuration('12:00')).toBe(720)
    expect(parseDuration('0:59')).toBe(59)
    expect(parseDuration(' 3:30 ')).toBe(210)
  })
  test('accepts what the iPhone number pad can type: 412, 4.12, 4,12', () => {
    expect(parseDuration('412')).toBe(252)
    expect(parseDuration('1230')).toBe(750)
    expect(parseDuration('4.12')).toBe(252)
    expect(parseDuration('4,12')).toBe(252)
    expect(parseDuration('475')).toBeNull()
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

describe('formatHoursMinutes', () => {
  test('setlist totals read as hh:mm, rounded to the minute', () => {
    expect(formatHoursMinutes(26 * 60)).toBe('00:26')
    expect(formatHoursMinutes(67 * 60 + 29)).toBe('01:07')
    expect(formatHoursMinutes(67 * 60 + 30)).toBe('01:08')
    expect(formatHoursMinutes(10 * 3600 + 5 * 60)).toBe('10:05')
    expect(formatHoursMinutes(0)).toBe('00:00')
  })
})
