import { describe, expect, test } from 'vitest'
import { parseSong } from '../../src/lib/chordpro/parse'
import { SAMPLE_SONG_BODY } from '../../src/lib/sample/songs'

describe('parseSong', () => {
  test('plain text becomes one unlabeled section of lyric lines', () => {
    const song = parseSong('Hello\nWorld')
    expect(song.sections).toEqual([
      {
        kind: 'none',
        label: null,
        lines: [
          { kind: 'lyrics', chunks: [{ chord: null, text: 'Hello' }] },
          { kind: 'lyrics', chunks: [{ chord: null, text: 'World' }] },
        ],
      },
    ])
  })

  test('inline chords split the line into chunks', () => {
    const [line] = parseSong('[Am]Todos os [F]dias').sections[0].lines
    expect(line).toEqual({
      kind: 'lyrics',
      chunks: [
        { chord: 'Am', text: 'Todos os ' },
        { chord: 'F', text: 'dias' },
      ],
    })
  })

  test('text before the first chord is its own chunk', () => {
    const [line] = parseSong('Hoje eu [D]vou').sections[0].lines
    expect(line).toEqual({
      kind: 'lyrics',
      chunks: [
        { chord: null, text: 'Hoje eu ' },
        { chord: 'D', text: 'vou' },
      ],
    })
  })

  test('accepts common chord shapes', () => {
    for (const c of ['C#m7', 'Bb', 'G/B', 'Dsus4', 'F#m7b5', 'Cmaj7', 'E7(9)']) {
      const [line] = parseSong(`[${c}]x`).sections[0].lines
      expect(line).toEqual({ kind: 'lyrics', chunks: [{ chord: c, text: 'x' }] })
    }
  })

  test('brackets that are not chords stay as text', () => {
    const [line] = parseSong('[hello]x').sections[0].lines
    expect(line).toEqual({ kind: 'lyrics', chunks: [{ chord: null, text: '[hello]x' }] })
  })

  test('metadata directives fill meta and produce no lines', () => {
    const song = parseSong(
      '{title: X}\n{artist: Y}\n{key: G}\n{duration: 4:12}\n{x_scroll_duration: 3:58}\nLa',
    )
    expect(song.meta).toEqual({ title: 'X', artist: 'Y', key: 'G', duration: 252, scrollDuration: 238 })
    expect(song.sections).toHaveLength(1)
    expect(song.sections[0].lines).toHaveLength(1)
  })

  test('t: is an alias for title and names are case-insensitive', () => {
    expect(parseSong('{t: X}').meta.title).toBe('X')
    expect(parseSong('{TITLE: X}').meta.title).toBe('X')
  })

  test('invalid durations are ignored', () => {
    expect(parseSong('{duration: abc}').meta.duration).toBeUndefined()
  })

  test('chorus section with default label', () => {
    const song = parseSong('{soc}\nLa\n{eoc}')
    expect(song.sections).toEqual([
      { kind: 'chorus', label: 'CHORUS', lines: [{ kind: 'lyrics', chunks: [{ chord: null, text: 'La' }] }] },
    ])
  })

  test('long-form directives, custom labels, verse and bridge', () => {
    const song = parseSong(
      '{start_of_verse: Verse 1}\nA\n{end_of_verse}\n{start_of_chorus}\nB\n{end_of_chorus}\n{sob}\nC\n{eob}',
    )
    expect(song.sections.map((s) => [s.kind, s.label])).toEqual([
      ['verse', 'Verse 1'],
      ['chorus', 'CHORUS'],
      ['bridge', 'BRIDGE'],
    ])
  })

  test('sov without label gets VERSE', () => {
    expect(parseSong('{sov}\nA\n{eov}').sections[0].label).toBe('VERSE')
  })

  test('lines after an end directive go into a new unlabeled section', () => {
    const song = parseSong('{soc}\nA\n{eoc}\nB')
    expect(song.sections.map((s) => s.kind)).toEqual(['chorus', 'none'])
    expect(song.sections[1].lines).toEqual([{ kind: 'lyrics', chunks: [{ chord: null, text: 'B' }] }])
  })

  test('starting a section implicitly closes the previous one', () => {
    const song = parseSong('{sov}\nA\n{soc}\nB\n{eoc}')
    expect(song.sections.map((s) => s.kind)).toEqual(['verse', 'chorus'])
  })

  test('comments', () => {
    expect(parseSong('{c: Solo}').sections[0].lines).toEqual([{ kind: 'comment', text: 'Solo' }])
    expect(parseSong('{comment: Solo}').sections[0].lines).toEqual([{ kind: 'comment', text: 'Solo' }])
  })

  test('start marker keeps its position', () => {
    const lines = parseSong('Intro\n{start}\nA').sections[0].lines
    expect(lines.map((l) => l.kind)).toEqual(['lyrics', 'start', 'lyrics'])
  })

  test('unknown directives are ignored and blank lines are empty', () => {
    const lines = parseSong('{foo: bar}\nA\n\nB').sections[0].lines
    expect(lines.map((l) => l.kind)).toEqual(['lyrics', 'empty', 'lyrics'])
  })

  test('empty unlabeled sections are dropped', () => {
    const song = parseSong('{soc}\nA\n{eoc}\n\n{sov}\nB\n{eov}')
    expect(song.sections.map((s) => s.kind)).toEqual(['chorus', 'verse'])
  })

  test('handles CRLF line endings', () => {
    expect(parseSong('A\r\nB').sections[0].lines).toHaveLength(2)
  })

  test('sample song uses every supported feature', () => {
    const song = parseSong(SAMPLE_SONG_BODY)
    expect(song.meta.title).toBeTruthy()
    expect(song.sections.some((s) => s.kind === 'chorus')).toBe(true)
    const lines = song.sections.flatMap((s) => s.lines)
    expect(lines.some((l) => l.kind === 'comment')).toBe(true)
    expect(lines.filter((l) => l.kind === 'start')).toHaveLength(1)
  })

  test('{start} written at the beginning of a lyric line still marks the start', () => {
    const lines = parseSong('One\n{start} Two\nThree').sections[0].lines
    expect(lines.map((l) => l.kind)).toEqual(['lyrics', 'start', 'lyrics', 'lyrics'])
    expect(lines[2]).toEqual({ kind: 'lyrics', chunks: [{ chord: null, text: 'Two' }] })
  })

  test('{Start} in any case is accepted', () => {
    expect(parseSong('{Start}\nGo').sections[0].lines[0]).toEqual({ kind: 'start' })
  })

  test('{start} attaches to the next lyric line, skipping blank lines and section starts', () => {
    const sections = parseSong('Intro\n{start}\n\n{sov: Verse 1}\nLine one').sections
    expect(sections[0].lines.map((l) => l.kind)).toEqual(['lyrics', 'empty'])
    expect(sections[1].lines.map((l) => l.kind)).toEqual(['start', 'lyrics'])
  })

  test('{pause} becomes a pause line, with optional text', () => {
    const lines = parseSong('A\n{pause}\nB\n{pause: Guitar solo}').sections[0].lines
    expect(lines).toEqual([
      { kind: 'lyrics', chunks: [{ chord: null, text: 'A' }] },
      { kind: 'pause', text: '' },
      { kind: 'lyrics', chunks: [{ chord: null, text: 'B' }] },
      { kind: 'pause', text: 'Guitar solo' },
    ])
  })
})
