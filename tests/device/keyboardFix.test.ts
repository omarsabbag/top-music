import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { installKeyboardFix } from '../../src/lib/device/keyboardFix'

let remove: () => void
const scroll = vi.fn()
beforeEach(() => {
  vi.useFakeTimers()
  scroll.mockClear()
  vi.stubGlobal('scrollTo', scroll)
  remove = installKeyboardFix()
})
afterEach(() => {
  remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('nudges the page once a text field loses focus and the keyboard is gone', () => {
  const ta = document.createElement('textarea')
  document.body.append(ta)
  ta.focus()
  ta.blur()
  vi.advanceTimersByTime(400)
  expect(scroll).toHaveBeenCalledTimes(2)
  ta.remove()
})

test('does nothing while another field has focus', () => {
  const a = document.createElement('input')
  const b = document.createElement('input')
  document.body.append(a, b)
  a.focus()
  b.focus()
  vi.advanceTimersByTime(400)
  expect(scroll).not.toHaveBeenCalled()
  a.remove()
  b.remove()
})
