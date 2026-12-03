import { parseSong } from '../chordpro/parse'
import type { Setlist, Song } from '../db/types'
import type { LiveFrom } from '../router'

const metaCache = new Map<string, ReturnType<typeof parseSong>['meta']>()

/** Parsed metadata of a song body (memoized by body text). */
export function songMeta(song: Song) {
  let meta = metaCache.get(song.body)
  if (!meta) {
    meta = parseSong(song.body).meta
    if (metaCache.size > 500) metaCache.clear()
    metaCache.set(song.body, meta)
  }
  return meta
}

export function songTitle(song: Song): string {
  return songMeta(song).title || 'Untitled'
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base' })

export function orderedSongIds(from: LiveFrom, songs: Song[], setlists: Setlist[]): string[] {
  const alive = songs.filter((s) => s.deletedAt === null)
  if (typeof from === 'object') {
    const list = setlists.find((l) => l.id === from.setlistId && l.deletedAt === null)
    if (!list) return []
    const ids = new Set(alive.map((s) => s.id))
    return list.songIds.filter((id) => ids.has(id))
  }
  return alive
    .filter((s) => from === 'all' || s.favorite)
    .sort((a, b) => collator.compare(songTitle(a), songTitle(b)))
    .map((s) => s.id)
}

export function neighbors(order: string[], id: string): { prev: string | null; next: string | null } {
  const i = order.indexOf(id)
  if (i < 0) return { prev: null, next: null }
  return { prev: order[i - 1] ?? null, next: order[i + 1] ?? null }
}

/** Total of {duration} in seconds; missing, deleted or untimed songs count as 0. */
export function setlistTotal(songIds: string[], songs: Song[]): number {
  const byId = new Map(songs.filter((s) => s.deletedAt === null).map((s) => [s.id, s]))
  return songIds.reduce((sum, id) => {
    const s = byId.get(id)
    return sum + (s ? (songMeta(s).duration ?? 0) : 0)
  }, 0)
}
