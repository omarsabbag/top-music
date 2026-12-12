import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { DEFAULT_KEYMAP } from '../input/keys'
import { SAMPLE_SONG_BODY } from '../sample/songs'
import { DEFAULT_INTERFACE_COLOR, DEFAULT_PROFILE, type DisplaySettings, type Skin } from '../settings/types'
import type { AppSettings, BackupData, DeviceState, ProfileRecord, Setlist, Song } from './types'

interface TopMusicDB extends DBSchema {
  songs: { key: string; value: Song }
  setlists: { key: string; value: Setlist }
  skins: { key: string; value: Skin }
  kv: { key: string; value: unknown }
}

type Collection = 'songs' | 'setlists' | 'skins'
type Rec = { id: string; updatedAt: number; deletedAt: number | null }

export interface Store {
  listSongs(): Promise<Song[]>
  getSong(id: string): Promise<Song | undefined>
  createSong(body: string): Promise<Song>
  saveSong(song: Song): Promise<Song>
  deleteSong(id: string): Promise<void>
  listSetlists(): Promise<Setlist[]>
  getSetlist(id: string): Promise<Setlist | undefined>
  saveSetlist(setlist: Setlist): Promise<Setlist>
  deleteSetlist(id: string): Promise<void>
  listSkins(): Promise<Skin[]>
  getSkin(id: string): Promise<Skin | undefined>
  saveSkin(skin: Skin): Promise<Skin>
  deleteSkin(id: string): Promise<void>
  getProfile(): Promise<ProfileRecord>
  saveProfile(settings: DisplaySettings): Promise<void>
  getAppSettings(): Promise<AppSettings>
  saveAppSettings(a: AppSettings): Promise<void>
  getDeviceState(): Promise<DeviceState>
  saveDeviceState(d: DeviceState): Promise<void>
  exportAll(): Promise<BackupData>
  replaceAll(data: BackupData): Promise<void>
}

/** Random v4 UUID. randomUUID only exists on HTTPS or localhost; on a plain-http LAN address
 *  (testing on the iPhone during development) build one from getRandomValues, which works everywhere. */
export const newId = (): string => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Detaches UI state (e.g. Svelte $state proxies) into plain, cloneable data. All records are JSON-safe. */
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

const defaultAppSettings = (): AppSettings => ({
  accentColor: DEFAULT_INTERFACE_COLOR,
  activeSkinId: null,
  keyMap: structuredClone(DEFAULT_KEYMAP),
  openAtTop: true,
  updatedAt: 0,
})
const defaultDevice = (): DeviceState => ({ syncedVersions: {}, lastExportAt: null, wakeHintShown: false })

/** Fixed id and version so every device seeds the identical sample and sync never duplicates it. */
export const SAMPLE_SONG_ID = 'sample-after-the-glow'

export async function openStore(dbName = 'top-music', now: () => number = Date.now): Promise<Store> {
  const db: IDBPDatabase<TopMusicDB> = await openDB<TopMusicDB>(dbName, 1, {
    upgrade(d) {
      d.createObjectStore('songs', { keyPath: 'id' })
      d.createObjectStore('setlists', { keyPath: 'id' })
      d.createObjectStore('skins', { keyPath: 'id' })
      d.createObjectStore('kv')
    },
  })

  if (!(await db.get('kv', 'seeded'))) {
    const tx = db.transaction(['songs', 'kv'], 'readwrite')
    await tx.objectStore('kv').put({ settings: structuredClone(DEFAULT_PROFILE), updatedAt: 0 } satisfies ProfileRecord, 'profile')
    await tx.objectStore('kv').put(defaultAppSettings(), 'app')
    await tx.objectStore('kv').put({ ...defaultDevice(), syncedVersions: { [SAMPLE_SONG_ID]: 0 } }, 'device')
    await tx.objectStore('songs').put({
      id: SAMPLE_SONG_ID,
      body: SAMPLE_SONG_BODY,
      settings: structuredClone(DEFAULT_PROFILE),
      favorite: false,
      createdAt: 0,
      updatedAt: 0,
      deletedAt: null,
    })
    await tx.objectStore('kv').put(true, 'seeded')
    await tx.done
    void navigator.storage?.persist?.().catch(() => false)
  }

  const live = <T extends Rec>(r: T | undefined) => (r && r.deletedAt === null ? r : undefined)
  const list = async <T extends Rec>(c: Collection) =>
    ((await db.getAll(c)) as unknown as T[]).filter((r) => r.deletedAt === null)
  const save = async <T extends Rec>(c: Collection, rec: T): Promise<T> => {
    const out = plain({ ...rec, updatedAt: now() })
    await db.put(c, out as never)
    return out
  }
  const remove = async (c: Collection, id: string, blank: (r: never) => object = (r) => r) => {
    const r = (await db.get(c, id)) as Rec | undefined
    if (!r) return
    const t = now()
    await db.put(c, { ...blank(r as never), deletedAt: t, updatedAt: t } as never)
  }
  const kv = async <T>(key: string, fallback: () => T): Promise<T> => ((await db.get('kv', key)) as T) ?? fallback()

  const store: Store = {
    listSongs: () => list<Song>('songs'),
    getSong: async (id) => live(await db.get('songs', id)),
    async createSong(body) {
      const profile = await kv<ProfileRecord>('profile', () => ({ settings: DEFAULT_PROFILE, updatedAt: 0 }))
      const t = now()
      const song: Song = {
        id: newId(),
        body,
        settings: plain(profile.settings),
        favorite: false,
        createdAt: t,
        updatedAt: t,
        deletedAt: null,
      }
      await db.put('songs', song)
      return song
    },
    saveSong: (s) => save('songs', s),
    deleteSong: (id) => remove('songs', id, (r: Song) => ({ ...r, body: '' })),
    listSetlists: () => list<Setlist>('setlists'),
    getSetlist: async (id) => live(await db.get('setlists', id)),
    saveSetlist: (s) => save('setlists', s),
    deleteSetlist: (id) => remove('setlists', id),
    listSkins: () => list<Skin>('skins'),
    getSkin: async (id) => live(await db.get('skins', id)),
    saveSkin: (s) => save('skins', s),
    deleteSkin: (id) => remove('skins', id),
    getProfile: () => kv<ProfileRecord>('profile', () => ({ settings: structuredClone(DEFAULT_PROFILE), updatedAt: 0 })),
    async saveProfile(settings) {
      await db.put('kv', { settings: plain(settings), updatedAt: now() } satisfies ProfileRecord, 'profile')
    },
    getAppSettings: () => kv<AppSettings>('app', defaultAppSettings),
    async saveAppSettings(a) {
      await db.put('kv', { ...plain(a), updatedAt: now() }, 'app')
    },
    getDeviceState: () => kv<DeviceState>('device', defaultDevice),
    async saveDeviceState(d) {
      await db.put('kv', plain(d), 'device')
    },
    async exportAll() {
      return {
        songs: await db.getAll('songs'),
        setlists: await db.getAll('setlists'),
        skins: await db.getAll('skins'),
        defaultProfile: await store.getProfile(),
        appSettings: await store.getAppSettings(),
      }
    },
    async replaceAll(input) {
      const data = plain(input)
      const tx = db.transaction(['songs', 'setlists', 'skins', 'kv'], 'readwrite')
      for (const c of ['songs', 'setlists', 'skins'] as const) {
        await tx.objectStore(c).clear()
        for (const r of data[c]) await tx.objectStore(c).put(r as never)
      }
      await tx.objectStore('kv').put(data.defaultProfile, 'profile')
      await tx.objectStore('kv').put(data.appSettings, 'app')
      await tx.done
    },
  }
  return store
}
