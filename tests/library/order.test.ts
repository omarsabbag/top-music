import { describe, expect, test } from 'vitest'
import type { Setlist, Song } from '../../src/lib/db/types'
import { neighbors, orderedSongIds, setlistTotal, songTitle } from '../../src/lib/library/order'
import { DEFAULT_PROFILE } from '../../src/lib/settings/types'

const song = (id: string, body: string, extra: Partial<Song> = {}): Song => ({
  id,
  body,
  settings: DEFAULT_PROFILE,
  favorite: false,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
  ...extra,
})

const songs = [
  song('b', '{title: banana}\n{duration: 3:00}'),
  song('a', '{title: Água}\n{duration: 1:30}', { favorite: true }),
  song('c', '{title: Cereja}'),
  song('x', '{title: Apagada}', { deletedAt: 5 }),
  song('u', 'no title here', { favorite: true }),
]
const setlists: Setlist[] = [
  { id: 'L', name: 'Show', songIds: ['c', 'x', 'missing', 'a'], updatedAt: 0, deletedAt: null },
]

describe('songTitle', () => {
  test('uses {title} or Untitled', () => {
    expect(songTitle(songs[0])).toBe('banana')
    expect(songTitle(songs[4])).toBe('Untitled')
  })
})

describe('orderedSongIds', () => {
  test('all: A–Z ignoring case and accents, without deleted', () => {
    expect(orderedSongIds('all', songs, setlists)).toEqual(['a', 'b', 'c', 'u'])
  })
  test('favorites only', () => {
    expect(orderedSongIds('favorites', songs, setlists)).toEqual(['a', 'u'])
  })
  test('setlist order, skipping deleted and unknown ids', () => {
    expect(orderedSongIds({ setlistId: 'L' }, songs, setlists)).toEqual(['c', 'a'])
  })
  test('unknown setlist → empty', () => {
    expect(orderedSongIds({ setlistId: 'nope' }, songs, setlists)).toEqual([])
  })
})

describe('neighbors', () => {
  const order = ['a', 'b', 'c']
  test('first', () => expect(neighbors(order, 'a')).toEqual({ prev: null, next: 'b' }))
  test('middle', () => expect(neighbors(order, 'b')).toEqual({ prev: 'a', next: 'c' }))
  test('last', () => expect(neighbors(order, 'c')).toEqual({ prev: 'b', next: null }))
  test('not in order', () => expect(neighbors(order, 'z')).toEqual({ prev: null, next: null }))
})

describe('setlistTotal', () => {
  test('sums known durations, ignoring missing and deleted', () => {
    expect(setlistTotal(['b', 'a', 'c', 'x', 'missing'], songs)).toBe(270)
  })
})
