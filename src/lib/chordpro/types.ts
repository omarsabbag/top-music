export type Chunk = { chord: string | null; text: string }

export type Line =
  | { kind: 'lyrics'; chunks: Chunk[] }
  | { kind: 'comment'; text: string }
  | { kind: 'start' }
  /** {pause}: auto-scroll stops when this reaches the middle of the screen. */
  | { kind: 'pause'; text: string }
  | { kind: 'empty' }

export type SectionKind = 'verse' | 'chorus' | 'bridge' | 'none'

export type Section = { kind: SectionKind; label: string | null; lines: Line[] }

export type SongMeta = {
  title?: string
  artist?: string
  key?: string
  /** Song length in seconds ({duration}). */
  duration?: number
  /** Play-to-end scroll time in seconds ({x_scroll_duration}). */
  scrollDuration?: number
}

export type ParsedSong = { meta: SongMeta; sections: Section[] }
