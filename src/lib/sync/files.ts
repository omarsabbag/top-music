import { parseSong } from '../chordpro/parse'
import { setMeta } from '../chordpro/meta'
import type { Song } from '../db/types'
import { songTitle } from '../library/order'
import { BACKUP_FILE_NAME, BackupError, type BackupFile } from './backup'

export const SONG_FILE_ACCEPT = '.txt,.cho,.chopro,.chordpro,.pro,text/plain'

export type ShareResult = 'shared' | 'downloaded' | 'cancelled' | 'failed'

/** Reads song files into ChordPro bodies, adding {title} from the file name when missing. */
export async function readSongFiles(files: File[]): Promise<string[]> {
  const out: string[] = []
  for (const file of files) {
    const text = (await file.text()).replace(/^﻿/, '')
    const name = file.name.replace(/\.[^.]+$/, '').trim()
    out.push(parseSong(text).meta.title ? text : setMeta(text, 'title', name || 'Untitled'))
  }
  return out
}

/** Offers a file through the iOS share sheet, falling back to a download. */
export async function shareOrDownload(file: File, opts: { download?: boolean } = {}): Promise<ShareResult> {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (!opts.download && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] })
      return 'shared'
    } catch (e) {
      // Never fall back to a download here: in an installed iPhone app it may save nothing,
      // and the caller would then wrongly mark everything as synced.
      return (e as DOMException)?.name === 'AbortError' ? 'cancelled' : 'failed'
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}

export function exportSongFile(song: Song): Promise<ShareResult> {
  const safe = songTitle(song).replace(/[\\/:*?"<>|]+/g, '-').trim() || 'song'
  return shareOrDownload(new File([song.body], `${safe}.cho`, { type: 'text/plain' }))
}

export async function readJsonFile(file: File): Promise<unknown> {
  try {
    return JSON.parse((await file.text()).replace(/^﻿/, ''))
  } catch {
    throw new BackupError('This file is not a valid backup (not JSON)')
  }
}

export function exportBackupFile(file: BackupFile, opts: { download?: boolean } = {}): Promise<ShareResult> {
  return shareOrDownload(new File([JSON.stringify(file)], BACKUP_FILE_NAME, { type: 'application/json' }), opts)
}
