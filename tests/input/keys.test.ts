import { describe, expect, test } from 'vitest'
import { actionForKey, assignKey, DEFAULT_KEYMAP } from '../../src/lib/input/keys'

describe('actionForKey', () => {
  test('default mapping', () => {
    expect(actionForKey(DEFAULT_KEYMAP, ' ')).toBe('playPause')
    expect(actionForKey(DEFAULT_KEYMAP, 'Enter')).toBe('playPause')
    expect(actionForKey(DEFAULT_KEYMAP, 'PageDown')).toBe('next')
    expect(actionForKey(DEFAULT_KEYMAP, 'ArrowRight')).toBe('next')
    expect(actionForKey(DEFAULT_KEYMAP, 'PageUp')).toBe('prev')
    expect(actionForKey(DEFAULT_KEYMAP, 'ArrowLeft')).toBe('prev')
    expect(actionForKey(DEFAULT_KEYMAP, 'ArrowUp')).toBe('nudgeBack')
    expect(actionForKey(DEFAULT_KEYMAP, 'ArrowDown')).toBe('nudgeForward')
  })
  test('unmapped key', () => expect(actionForKey(DEFAULT_KEYMAP, 'x')).toBeNull())
})

describe('assignKey', () => {
  test('moves a key from its old action', () => {
    const map = assignKey(DEFAULT_KEYMAP, 'next', ' ')
    expect(map.next).toContain(' ')
    expect(map.playPause).not.toContain(' ')
    expect(actionForKey(map, ' ')).toBe('next')
  })
  test('does not mutate the input', () => {
    assignKey(DEFAULT_KEYMAP, 'next', ' ')
    expect(DEFAULT_KEYMAP.playPause).toContain(' ')
  })
  test('assigning an existing key is idempotent', () => {
    const map = assignKey(DEFAULT_KEYMAP, 'next', 'PageDown')
    expect(map.next.filter((k) => k === 'PageDown')).toHaveLength(1)
  })
})
