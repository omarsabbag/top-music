import { describe, expect, test } from 'vitest'
import { parseRoute, routeToHash, type Route } from '../src/lib/router'

const cases: [string, Route][] = [
  ['#/', { name: 'library' }],
  ['#/live/abc?from=all', { name: 'live', songId: 'abc', from: 'all' }],
  ['#/live/abc?from=favorites', { name: 'live', songId: 'abc', from: 'favorites' }],
  ['#/live/abc?from=setlist:s1', { name: 'live', songId: 'abc', from: { setlistId: 's1' } }],
  ['#/song/new', { name: 'songEdit', songId: 'new' }],
  ['#/song/abc', { name: 'songEdit', songId: 'abc' }],
  ['#/setlist/new', { name: 'setlistEdit', setlistId: 'new' }],
  ['#/setlist/s1', { name: 'setlistEdit', setlistId: 's1' }],
  ['#/setlists/s1', { name: 'setlist', setlistId: 's1' }],
  ['#/settings', { name: 'settings', songId: null }],
  ['#/settings?song=abc', { name: 'settings', songId: 'abc' }],
  ['#/settings/pedal', { name: 'pedal' }],
  ['#/skins', { name: 'skins' }],
  ['#/sync', { name: 'sync' }],
  ['#/skins/new', { name: 'skinEdit', skinId: 'new' }],
  ['#/skins/k1', { name: 'skinEdit', skinId: 'k1' }],
]

describe('router', () => {
  test.each(cases)('parses %s', (hash, route) => {
    expect(parseRoute(hash)).toEqual(route)
  })
  test.each(cases)('round-trips %s', (_hash, route) => {
    expect(parseRoute(routeToHash(route))).toEqual(route)
  })
  test('encodes ids safely', () => {
    const route: Route = { name: 'live', songId: 'a b/c', from: { setlistId: 'x:y' } }
    expect(parseRoute(routeToHash(route))).toEqual(route)
  })
  test.each(['', '#', '#/nope', '#/live', 'garbage'])('unknown %s → library', (hash) => {
    expect(parseRoute(hash)).toEqual({ name: 'library' })
  })
  test('live without from defaults to all', () => {
    expect(parseRoute('#/live/abc')).toEqual({ name: 'live', songId: 'abc', from: 'all' })
  })
})
