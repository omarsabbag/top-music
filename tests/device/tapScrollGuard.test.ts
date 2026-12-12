import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { guardTapScroll } from '../../src/lib/device/tapScrollGuard'

let el: HTMLElement
let remove: () => void
let y = 0
const scroll = vi.fn((_x: number, ny: number) => (y = ny))
const pe = (type: string, clientX: number, clientY: number) => {
  const e = new MouseEvent(type, { clientX, clientY, bubbles: true })
  el.dispatchEvent(e)
}
beforeEach(() => {
  y = 1000
  scroll.mockClear()
  vi.stubGlobal('scrollTo', scroll)
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => y })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
  el = document.createElement('textarea')
  document.body.append(el)
  remove = guardTapScroll(el, { topInset: () => 60 })
})
afterEach(() => {
  remove()
  el.remove()
  vi.unstubAllGlobals()
})

test('a tap on a visible spot keeps the page where it was', () => {
  pe('pointerdown', 100, 300)
  pe('pointerup', 100, 300)
  y = 1400 // iOS scrolls on its own
  dispatchEvent(new Event('scroll'))
  expect(scroll).toHaveBeenLastCalledWith(expect.any(Number), 1000)
})

test('a drag (the user scrolling) is left alone', () => {
  pe('pointerdown', 100, 500)
  pe('pointerup', 100, 300)
  y = 1200
  dispatchEvent(new Event('scroll'))
  expect(scroll).not.toHaveBeenCalled()
})

test('a tap low on the screen, where the keyboard will cover it, may scroll', () => {
  pe('pointerdown', 100, 790)
  pe('pointerup', 100, 790)
  y = 1300
  dispatchEvent(new Event('scroll'))
  expect(scroll).not.toHaveBeenCalled()
})
