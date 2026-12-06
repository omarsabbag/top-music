import type { SongMeta } from '../chordpro/types'
import { DEFAULT_PROFILE, FALLBACK_SCROLL_SECONDS, type DisplaySettings, type Skin } from './types'

/** Effective settings: the active skin's checked fields over the song's own settings. */
export function resolveSettings(song: DisplaySettings, skin: Skin | null): DisplaySettings {
  // Defaults first: settings saved by older versions may miss newer fields.
  return { ...DEFAULT_PROFILE, ...song, ...(skin?.overrides ?? {}) }
}

/** Where an edit made while viewing a song should be saved. */
export function editTarget(field: keyof DisplaySettings, skin: Skin | null): 'song' | 'skin' {
  return skin && field in skin.overrides ? 'skin' : 'song'
}

export function effectiveScrollSeconds(meta: SongMeta): number {
  return meta.scrollDuration ?? meta.duration ?? FALLBACK_SCROLL_SECONDS
}
