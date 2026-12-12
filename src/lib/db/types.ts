import type { KeyMap } from '../input/keys'
import type { DisplaySettings, Skin } from '../settings/types'

export type Song = {
  id: string
  /** ChordPro text — the single source of truth for title, artist, key, durations. */
  body: string
  settings: DisplaySettings
  favorite: boolean
  createdAt: number
  updatedAt: number
  deletedAt: number | null
}

export type Setlist = {
  id: string
  name: string
  songIds: string[]
  /** Missing on setlists made before sorting existed. */
  createdAt?: number
  updatedAt: number
  deletedAt: number | null
}

export type ProfileRecord = { settings: DisplaySettings; updatedAt: number }

export type AppSettings = {
  accentColor: string
  activeSkinId: string | null
  keyMap: KeyMap
  /** Show screen always starts at the top. Missing (older data) counts as on. */
  openAtTop?: boolean
  updatedAt: number
}

/** Per-device state; never synced. */
export type DeviceState = {
  /** id → updatedAt of the version last sent or received through a backup. */
  syncedVersions: Record<string, number>
  lastExportAt: number | null
  wakeHintShown: boolean
}

export type BackupData = {
  songs: Song[]
  setlists: Setlist[]
  skins: Skin[]
  defaultProfile: ProfileRecord
  appSettings: AppSettings
}

export type { Skin }
