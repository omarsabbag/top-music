import { describe, expect, test } from 'vitest'
import type { Setlist, Song } from '../../src/lib/db/types'
import { sortSetlists, sortSongs } from '../../src/lib/library/sort'
import { DEFAULT_PROFILE } from '../../src/lib/settings/types'

const song = (id: string, title: string, createdAt: number, updatedAt: number): Song => ({
  id,
  body: `{title: ${title}}`,
  settings: DEFAULT_PROFILE,
  favorite: false,
  createdAt,
  updatedAt,
  deletedAt: null,
})
const songs = [song('b', 'banana', 2, 30), song('a', 'Água', 3, 10), song('c', 'Cereja', 1, 20)]
const ids = (xs: { id: string }[]) => xs.map((x) => x.id)

describe('sortSongs', () => {
  test('title A→Z ignoring accents and case; inverted Z→A', () => {
    expect(ids(sortSongs(songs, 'title', false))).toEqual(['a', 'b', 'c'])
    expect(ids(sortSongs(songs, 'title', true))).toEqual(['c', 'b', 'a'])
  })
  test('dates are newest first; inverted oldest first', () => {
    expect(ids(sortSongs(songs, 'created', false))).toEqual(['a', 'b', 'c'])
    expect(ids(sortSongs(songs, 'edited', false))).toEqual(['b', 'c', 'a'])
    expect(ids(sortSongs(songs, 'edited', true))).toEqual(['a', 'c', 'b'])
  })
  test('does not mutate the input', () => {
    const copy = [...songs]
    sortSongs(songs, 'title', false)
    expect(songs).toEqual(copy)
  })
})

describe('sortSetlists', () => {
  const lists: Setlist[] = [
    { id: 'x', name: 'Zebra', songIds: [], createdAt: 5, updatedAt: 5, deletedAt: null },
    { id: 'y', name: 'alpha', songIds: [], updatedAt: 9, deletedAt: null },
  ]
  test('by name, and by created falling back to updatedAt for older setlists', () => {
    expect(ids(sortSetlists(lists, 'title', false))).toEqual(['y', 'x'])
    expect(ids(sortSetlists(lists, 'created', false))).toEqual(['y', 'x'])
    expect(ids(sortSetlists(lists, 'created', true))).toEqual(['x', 'y'])
  })
})
