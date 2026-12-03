import type { Setlist, Song } from '../db/types'
import { songTitle } from './order'

export type SortKey = 'title' | 'created' | 'edited'
export const SORT_LABELS: Record<SortKey, string> = { title: 'Title', created: 'Date created', edited: 'Date edited' }

const collator = new Intl.Collator(undefined, { sensitivity: 'base' })

/** Title A→Z; dates newest first. `inverted` flips the order. Returns a new array. */
function sortBy<T>(items: T[], key: SortKey, inverted: boolean, title: (x: T) => string, created: (x: T) => number, edited: (x: T) => number): T[] {
  const cmp =
    key === 'title'
      ? (a: T, b: T) => collator.compare(title(a), title(b))
      : key === 'created'
        ? (a: T, b: T) => created(b) - created(a)
        : (a: T, b: T) => edited(b) - edited(a)
  const out = [...items].sort(cmp)
  return inverted ? out.reverse() : out
}

export function sortSongs(songs: Song[], key: SortKey, inverted: boolean): Song[] {
  return sortBy(songs, key, inverted, songTitle, (s) => s.createdAt, (s) => s.updatedAt)
}

export function sortSetlists(lists: Setlist[], key: SortKey, inverted: boolean): Setlist[] {
  return sortBy(lists, key, inverted, (l) => l.name, (l) => l.createdAt ?? l.updatedAt, (l) => l.updatedAt)
}
