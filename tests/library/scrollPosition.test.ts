import { beforeEach, expect, test } from 'vitest'
import { savedPosition, savePosition } from '../../src/lib/library/scrollPosition'

beforeEach(() => localStorage.clear())

test('remembers where each song was left', () => {
  savePosition('a', 0.4)
  savePosition('b', 0.7)
  expect(savedPosition('a')).toBe(0.4)
  expect(savedPosition('b')).toBe(0.7)
  expect(savedPosition('c')).toBe(0)
})

test('a song left at the top or at the end starts from the top', () => {
  savePosition('a', 0.4)
  savePosition('a', 1)
  expect(savedPosition('a')).toBe(0)
  savePosition('b', 0)
  expect(savedPosition('b')).toBe(0)
})

test('damaged data is ignored', () => {
  localStorage.setItem('tm.scrollPos', '{oops')
  expect(savedPosition('a')).toBe(0)
})
