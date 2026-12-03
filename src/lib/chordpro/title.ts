import { setMeta } from './meta'
import { parseSong } from './parse'

const MAX = 40

/** Text of the first lyric line (chords removed), shortened for use as a title. */
export function firstLyricLine(body: string): string | null {
  for (const section of parseSong(body).sections) {
    for (const line of section.lines) {
      if (line.kind !== 'lyrics') continue
      const text = line.chunks.map((c) => c.text).join('').replace(/\s+/g, ' ').trim()
      if (!text) continue
      if (text.length <= MAX) return text
      const cut = text.slice(0, MAX)
      const space = cut.lastIndexOf(' ')
      return (space > 10 ? cut.slice(0, space) : cut).trimEnd() + '…'
    }
  }
  return null
}

/** Adds {title} from the first lyric line when the song has no title. */
export function withAutoTitle(body: string): string {
  if (parseSong(body).meta.title) return body
  const t = firstLyricLine(body)
  return t ? setMeta(body, 'title', t) : body
}
