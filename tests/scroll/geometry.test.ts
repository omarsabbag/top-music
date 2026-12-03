import { expect, test } from 'vitest'
import { scrollGeometry, START_MARGIN } from '../../src/lib/scroll/geometry'

test('without {start}, the lyrics begin at the very top and end flush with the bottom', () => {
  // content 2000, viewport 600 → scroll 1400 px from top to the last line at the bottom edge
  expect(scrollGeometry(2000, 600, 0)).toEqual({ startY: 0, distance: 1400 })
})

test('{start} further down: that line begins near the top, still ending flush with the bottom', () => {
  const g = scrollGeometry(2000, 600, 300)
  expect(g.startY).toBe(-(300 - START_MARGIN))
  expect(g.distance).toBe(1400 - (300 - START_MARGIN))
})

test('song that fits on screen: nothing to scroll, never negative', () => {
  expect(scrollGeometry(500, 600, 0)).toEqual({ startY: 0, distance: 0 })
  expect(scrollGeometry(700, 600, 400).distance).toBe(0)
})

test('{start} near the end never scrolls past the last line', () => {
  const g = scrollGeometry(1000, 600, 900)
  expect(g.startY).toBe(-400)
  expect(g.distance).toBe(0)
})
