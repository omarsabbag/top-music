import { describe, expect, test } from 'vitest'
import { setMeta } from '../../src/lib/chordpro/meta'
import { parseSong } from '../../src/lib/chordpro/parse'

describe('setMeta', () => {
  test('replaces an existing directive and keeps other lines byte-identical', () => {
    const text = '{title: A}\n{artist: Z}\n[G]  La  la\n'
    expect(setMeta(text, 'title', 'B')).toBe('{title: B}\n{artist: Z}\n[G]  La  la\n')
  })

  test('replaces the t: alias as title', () => {
    expect(setMeta('{t: A}\nLa', 'title', 'B')).toBe('{title: B}\nLa')
  })

  test('inserts after the last leading directive', () => {
    expect(setMeta('{title: A}\n{artist: Z}\nLa', 'key', 'G')).toBe('{title: A}\n{artist: Z}\n{key: G}\nLa')
  })

  test('inserts at line 0 when there are no leading directives', () => {
    expect(setMeta('La\nLe', 'title', 'A')).toBe('{title: A}\nLa\nLe')
  })

  test('section directives do not count as leading metadata', () => {
    expect(setMeta('{soc}\nLa\n{eoc}', 'title', 'A')).toBe('{title: A}\n{soc}\nLa\n{eoc}')
  })

  test('null removes the directive', () => {
    expect(setMeta('{title: A}\n{key: G}\nLa', 'key', null)).toBe('{title: A}\nLa')
  })

  test('null on a missing directive changes nothing', () => {
    expect(setMeta('La', 'key', null)).toBe('La')
  })

  test('round-trips through parseSong', () => {
    expect(parseSong(setMeta('La', 'duration', '4:12')).meta.duration).toBe(252)
    expect(parseSong(setMeta('La', 'x_scroll_duration', '3:58')).meta.scrollDuration).toBe(238)
  })

  test('works on empty text', () => {
    expect(setMeta('', 'title', 'A')).toBe('{title: A}\n')
  })
})
