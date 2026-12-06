import { expect, test } from 'vitest'
import { DEFAULT_SORT, parseSortPrefs } from '../../src/lib/library/sort'
import { copyName } from '../../src/lib/settings/skins'

test('each Library tab keeps its own sort and inverted choice', () => {
  const prefs = parseSortPrefs(JSON.stringify({ all: { key: 'edited', inverted: true }, setlists: { key: 'title', inverted: false } }))
  expect(prefs.all).toEqual({ key: 'edited', inverted: true })
  expect(prefs.setlists).toEqual({ key: 'title', inverted: false })
  expect(prefs.favorites).toEqual(DEFAULT_SORT)
})

test('missing or damaged saved prefs fall back to Title A→Z', () => {
  expect(parseSortPrefs(null).all).toEqual(DEFAULT_SORT)
  expect(parseSortPrefs('{oops').favorites).toEqual(DEFAULT_SORT)
  expect(parseSortPrefs(JSON.stringify({ all: { key: 'nope', inverted: 'yes' } })).all).toEqual(DEFAULT_SORT)
})

test('duplicated skins get a free "copy" name', () => {
  expect(copyName('Stage', ['Stage'])).toBe('Stage copy')
  expect(copyName('Stage', ['Stage', 'Stage copy'])).toBe('Stage copy 2')
  expect(copyName('Stage', ['Stage', 'Stage copy', 'Stage copy 2'])).toBe('Stage copy 3')
})
