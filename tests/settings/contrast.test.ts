import { expect, test } from 'vitest'
import { onColor } from '../../src/lib/settings/contrast'

test('dark text on light accents, white text on dark accents', () => {
  expect(onColor('#D4F55A')).toBe('#000000')
  expect(onColor('#FFFFFF')).toBe('#000000')
  expect(onColor('#1E3A8A')).toBe('#FFFFFF')
  expect(onColor('#000000')).toBe('#FFFFFF')
})

test('invalid colours fall back to black text', () => {
  expect(onColor('nope')).toBe('#000000')
})
