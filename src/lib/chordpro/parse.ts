import { parseDuration } from '../time/duration'
import type { Chunk, Line, ParsedSong, Section, SectionKind, SongMeta } from './types'

const CHORD_RE = /^[A-G][#b]?[a-zA-Z0-9#b+\-()°ø]*(\/[A-G][#b]?)?$/
const DIRECTIVE_RE = /^\{\s*([\w-]+)\s*(?::\s*(.*?))?\s*\}$/

const DEFAULT_LABELS: Record<Exclude<SectionKind, 'none'>, string> = {
  verse: 'VERSE',
  chorus: 'CHORUS',
  bridge: 'BRIDGE',
}

const SECTION_START: Record<string, Exclude<SectionKind, 'none'>> = {
  start_of_verse: 'verse',
  sov: 'verse',
  start_of_chorus: 'chorus',
  soc: 'chorus',
  start_of_bridge: 'bridge',
  sob: 'bridge',
}

const SECTION_END = new Set(['end_of_verse', 'eov', 'end_of_chorus', 'eoc', 'end_of_bridge', 'eob'])

export function isChord(s: string): boolean {
  return CHORD_RE.test(s)
}

function parseLyrics(line: string): Chunk[] {
  const chunks: Chunk[] = []
  const re = /\[([^\]]*)\]/g
  let pendingChord: string | null = null
  let text = ''
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(line))) {
    if (!isChord(m[1])) continue
    text += line.slice(last, m.index)
    if (pendingChord !== null || text !== '') chunks.push({ chord: pendingChord, text })
    pendingChord = m[1]
    text = ''
    last = m.index + m[0].length
  }
  text += line.slice(last)
  if (pendingChord !== null || text !== '' || chunks.length === 0) chunks.push({ chord: pendingChord, text })
  return chunks
}

export function parseSong(text: string): ParsedSong {
  const meta: SongMeta = {}
  const sections: Section[] = []
  let current: Section = { kind: 'none', label: null, lines: [] }
  // {start} is placed right before the next lyric or note, so the arrow never points at a gap.
  let pendingStart = false
  const push = (line: Line) => {
    if (pendingStart && line.kind !== 'empty') {
      current.lines.push({ kind: 'start' })
      pendingStart = false
    }
    current.lines.push(line)
  }

  const close = () => {
    sections.push(current)
    current = { kind: 'none', label: null, lines: [] }
  }

  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim()
    const d = DIRECTIVE_RE.exec(line)
    if (d) {
      const name = d[1].toLowerCase()
      const value = (d[2] ?? '').trim()
      if (name === 'title' || name === 't') meta.title = value
      else if (name === 'artist') meta.artist = value
      else if (name === 'key') meta.key = value
      else if (name === 'duration') {
        const v = parseDuration(value)
        if (v !== null) meta.duration = v
      } else if (name === 'x_scroll_duration') {
        const v = parseDuration(value)
        if (v !== null) meta.scrollDuration = v
      } else if (name === 'comment' || name === 'c') push({ kind: 'comment', text: value })
      else if (name === 'start') pendingStart = true
      else if (name === 'pause') push({ kind: 'pause', text: value })
      else if (name in SECTION_START) {
        close()
        const kind = SECTION_START[name]
        current = { kind, label: value || DEFAULT_LABELS[kind], lines: [] }
      } else if (SECTION_END.has(name)) close()
      continue
    }
    // "{start} Lyrics" on one line: marker first, then the lyrics.
    const inline = /^\{\s*start\s*\}\s*(.+)$/i.exec(line)
    if (inline) {
      pendingStart = true
      push({ kind: 'lyrics', chunks: parseLyrics(inline[1]) })
      continue
    }
    const out: Line = line === '' ? { kind: 'empty' } : { kind: 'lyrics', chunks: parseLyrics(raw.trimEnd()) }
    push(out)
  }
  if (pendingStart) current.lines.push({ kind: 'start' })
  close()

  return {
    meta,
    sections: sections.filter((s) => s.kind !== 'none' || s.lines.some((l) => l.kind !== 'empty')),
  }
}
