import { beforeEach, expect, test } from 'vitest'
import { lastPlayed, rememberPlayed } from '../../src/lib/library/lastPlayed'

beforeEach(() => localStorage.clear())

test('each setlist remembers the last song opened from it', () => {
  rememberPlayed('set-a', 'song-1')
  rememberPlayed('set-b', 'song-9')
  rememberPlayed('set-a', 'song-2')
  expect(lastPlayed('set-a')).toBe('song-2')
  expect(lastPlayed('set-b')).toBe('song-9')
  expect(lastPlayed('set-c')).toBeNull()
})

test('the memory survives a restart (kept in localStorage)', () => {
  rememberPlayed('set-a', 'song-3')
  expect(JSON.parse(localStorage.getItem('tm.lastPlayed')!)).toEqual({ 'set-a': 'song-3' })
})

test('damaged saved data is ignored', () => {
  localStorage.setItem('tm.lastPlayed', '{oops')
  expect(lastPlayed('set-a')).toBeNull()
  rememberPlayed('set-a', 'song-1')
  expect(lastPlayed('set-a')).toBe('song-1')
})
