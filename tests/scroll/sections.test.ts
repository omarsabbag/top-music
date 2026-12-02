import { expect, test } from 'vitest'
import { sectionStates } from '../../src/lib/scroll/sections'

test('section containing the reading line is current', () => {
  expect(sectionStates([0, 300, 600], 350)).toEqual(['past', 'current', 'future'])
})
test('before the first section everything is future', () => {
  expect(sectionStates([100, 300], 50)).toEqual(['future', 'future'])
})
test('after the last top the last section is current', () => {
  expect(sectionStates([0, 300, 600], 5000)).toEqual(['past', 'past', 'current'])
})
test('exactly on a top counts as that section', () => {
  expect(sectionStates([0, 300], 300)).toEqual(['past', 'current'])
})
test('no sections', () => {
  expect(sectionStates([], 10)).toEqual([])
})
