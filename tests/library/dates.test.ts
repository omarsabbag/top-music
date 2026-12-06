import 'fake-indexeddb/auto'
import { expect, test } from 'vitest'
import { openStore } from '../../src/lib/db/store'
import { songTitle } from '../../src/lib/library/order'
import { sortSongs } from '../../src/lib/library/sort'

test('editing an older song changes "Date edited" but not "Date created"', async () => {
  let t = 1000
  const store = await openStore('dates-test', () => t)
  const a = await store.createSong('{title: A}')
  t = 2000
  await store.createSong('{title: B}')
  t = 3000
  await store.createSong('{title: C}')
  t = 4000
  await store.saveSong({ ...a, body: '{title: A}\nnew line' })

  const songs = (await store.listSongs()).filter((s) => s.id !== 'sample-after-the-glow')
  const titles = (key: 'created' | 'edited') => sortSongs(songs, key, false).map(songTitle)
  expect(titles('created')).toEqual(['C', 'B', 'A'])
  expect(titles('edited')).toEqual(['A', 'C', 'B'])
})
