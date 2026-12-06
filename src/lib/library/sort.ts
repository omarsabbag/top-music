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

export type LibraryTab = 'all' | 'favorites' | 'setlists'
export type SortPref = { key: SortKey; inverted: boolean }
export const DEFAULT_SORT: SortPref = { key: 'title', inverted: false }

/** Reads the saved per-tab sort choices; anything missing or damaged falls back to Title A→Z. */
export function parseSortPrefs(raw: string | null): Record<LibraryTab, SortPref> {
  let saved: Record<string, unknown> = {}
  try {
    saved = raw ? (JSON.parse(raw) ?? {}) : {}
  } catch {
    saved = {}
  }
  const one = (v: unknown): SortPref => {
    const p = v as Partial<SortPref> | undefined
    return p && typeof p === 'object' && p.key && p.key in SORT_LABELS && typeof p.inverted === 'boolean'
      ? { key: p.key, inverted: p.inverted }
      : { ...DEFAULT_SORT }
  }
  return { all: one(saved.all), favorites: one(saved.favorites), setlists: one(saved.setlists) }
}
