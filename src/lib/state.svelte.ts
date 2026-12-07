import { openStore, type Store } from './db/store'
import type { AppSettings, DeviceState, Setlist, Song } from './db/types'
import { DEFAULT_KEYMAP } from './input/keys'
import { DEFAULT_ACCENT, DEFAULT_PROFILE, type DisplaySettings, type Skin } from './settings/types'

/** Session-wide reactive state shared between screens. */
export const session = $state({
  /** True after the first mapped pedal key arrives in this session. */
  pedalSeen: false,
  /** True once the "screen may sleep" hint was shown (persisted in DeviceState). */
  wakeHintShown: false,
  toast: null as string | null,
  /** The Sync sheet (opened from the tab bar or the Library reminder). */
  syncOpen: false,
  /** Where to resume the show screen after a detour (e.g. to Settings). */
  resume: null as { songId: string; progress: number } | null,
})

export const app = $state({
  ready: false,
  error: null as string | null,
  songs: [] as Song[],
  setlists: [] as Setlist[],
  skins: [] as Skin[],
  profile: { ...DEFAULT_PROFILE } as DisplaySettings,
  settings: { accentColor: DEFAULT_ACCENT, activeSkinId: null, keyMap: DEFAULT_KEYMAP, updatedAt: 0 } as AppSettings,
  device: { syncedVersions: {}, lastExportAt: null, wakeHintShown: false } as DeviceState,
})

let store: Store | null = null

export function db(): Store {
  if (!store) throw new Error('Store not open')
  return store
}

export async function reload(): Promise<void> {
  const s = db()
  const [songs, setlists, skins, profile, settings, device] = await Promise.all([
    s.listSongs(),
    s.listSetlists(),
    s.listSkins(),
    s.getProfile(),
    s.getAppSettings(),
    s.getDeviceState(),
  ])
  // Older records may lack newer display fields (e.g. line spacing): fill with defaults.
  app.songs = songs.map((x) => ({ ...x, settings: { ...DEFAULT_PROFILE, ...x.settings } }))
  app.setlists = setlists
  app.skins = skins
  app.profile = { ...DEFAULT_PROFILE, ...profile.settings }
  app.settings = settings
  app.device = device
  session.wakeHintShown = device.wakeHintShown
}

export async function initApp(): Promise<void> {
  try {
    store = await openStore()
    await reload()
    app.ready = true
  } catch (e) {
    app.error = e instanceof Error ? e.message : String(e)
  }
}

export function activeSkin(): Skin | null {
  return app.skins.find((k) => k.id === app.settings.activeSkinId) ?? null
}

let toastTimer: ReturnType<typeof setTimeout> | undefined
export function toast(message: string): void {
  session.toast = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (session.toast = null), 2600)
}

/** Runs a store mutation, then refreshes the reactive copies. */
export async function mutate<T>(fn: (s: Store) => Promise<T>): Promise<T> {
  const out = await fn(db())
  await reload()
  return out
}
