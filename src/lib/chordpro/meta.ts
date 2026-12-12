export type MetaKey = 'title' | 'artist' | 'key' | 'duration' | 'x_scroll_duration'

const DIRECTIVE_RE = /^\{\s*([\w-]+)\s*(?::.*)?\}$/
const ALIASES: Record<string, MetaKey> = { t: 'title' }
const NON_META = new Set([
  'start', 'comment', 'c', 'pause',
  'start_of_verse', 'sov', 'end_of_verse', 'eov',
  'start_of_chorus', 'soc', 'end_of_chorus', 'eoc',
  'start_of_bridge', 'sob', 'end_of_bridge', 'eob',
])

function directiveName(line: string): string | null {
  const m = DIRECTIVE_RE.exec(line.trim())
  return m ? m[1].toLowerCase() : null
}

/** Sets, replaces or (with null) removes a metadata directive in ChordPro text. */
export function setMeta(text: string, key: MetaKey, value: string | null): string {
  const lines = text.split('\n')
  const idx = lines.findIndex((l) => {
    const n = directiveName(l)
    return n !== null && (ALIASES[n] ?? n) === key
  })
  const directive = `{${key}: ${value}}`

  if (idx >= 0) {
    if (value === null) lines.splice(idx, 1)
    else lines[idx] = directive
    return lines.join('\n')
  }
  if (value === null) return text

  let insertAt = 0
  while (insertAt < lines.length) {
    const n = directiveName(lines[insertAt])
    if (n === null || NON_META.has(n)) break
    insertAt++
  }
  lines.splice(insertAt, 0, directive)
  return lines.join('\n')
}
