import { expect, test } from 'vitest'
import { FONT_STACKS } from '../../src/lib/settings/fonts'
import { FONT_FAMILIES } from '../../src/lib/settings/types'

test('a condensed font is offered for lyrics', () => {
  expect(FONT_FAMILIES).toContain('Roboto Condensed')
})

test('every font family has a CSS stack', () => {
  for (const f of FONT_FAMILIES) expect(FONT_STACKS[f]).toBeTruthy()
})

test('Barlow Condensed is offered', () => {
  expect(FONT_FAMILIES).toContain('Barlow Condensed')
})

test('Sofia Sans Extra Condensed (regular) is offered', () => {
  expect(FONT_FAMILIES).toContain('Sofia Sans Extra Condensed')
  expect(FONT_STACKS['Sofia Sans Extra Condensed']).toMatch(/^"Sofia Sans Extra Condensed"/)
})
