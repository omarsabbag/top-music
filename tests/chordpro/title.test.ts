import { expect, test } from 'vitest'
import { firstLyricLine, withAutoTitle } from '../../src/lib/chordpro/title'

test('first lyric line, without chords or directives', () => {
  expect(firstLyricLine('{key: G}\n\n{soc}\n[A]Yesterday I\'ve [D]got so old\nmore')).toBe("Yesterday I've got so old")
  expect(firstLyricLine('{start}For me to you')).toBe('For me to you')
  expect(firstLyricLine('{c: Intro}\n\n')).toBeNull()
})

test('long first lines are shortened on a word boundary', () => {
  const t = firstLyricLine('one two three four five six seven eight nine ten eleven twelve')!
  expect(t.length).toBeLessThanOrEqual(41)
  expect(t.endsWith('…')).toBe(true)
})

test('adds {title} from the first line only when the song has none', () => {
  expect(withAutoTitle('Hello world\nline 2')).toBe('{title: Hello world}\nHello world\nline 2')
  expect(withAutoTitle('{title: Mine}\nHello')).toBe('{title: Mine}\nHello')
  expect(withAutoTitle('')).toBe('')
})
