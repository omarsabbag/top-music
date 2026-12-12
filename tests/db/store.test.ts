import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, test } from 'vitest'
import { openStore, type Store } from '../../src/lib/db/store'
import { DEFAULT_PROFILE } from '../../src/lib/settings/types'
import { DEFAULT_KEYMAP } from '../../src/lib/input/keys'

let n = 0
let t = 1000
let store: Store

beforeEach(async () => {
  t = 1000
  store = await openStore(`test-${n++}`, () => t)
})

describe('first open', () => {
  test('seeds one sample song, the default profile and app settings', async () => {
    const songs = await store.listSongs()
    expect(songs).toHaveLength(1)
    expect(songs[0].body).toContain('{title: After the glow}')
    expect((await store.getProfile()).settings).toEqual(DEFAULT_PROFILE)
    const app = await store.getAppSettings()
    expect(app.accentColor).toBe('#4FC3F7')
    expect(app.activeSkinId).toBeNull()
    expect(app.openAtTop).toBe(true)
    expect(app.keyMap).toEqual(DEFAULT_KEYMAP)
    expect(await store.getDeviceState()).toEqual({ syncedVersions: { 'sample-after-the-glow': 0 }, lastExportAt: null, wakeHintShown: false })
  })

  test('reopening does not seed again', async () => {
    const name = `reopen-${n++}`
    await openStore(name, () => t)
    const again = await openStore(name, () => t)
    expect(await again.listSongs()).toHaveLength(1)
  })
})

describe('songs', () => {
  test('createSong copies the current default profile', async () => {
    await store.saveProfile({ ...DEFAULT_PROFILE, fontSize: 40 })
    const song = await store.createSong('Hello')
    expect(song.settings.fontSize).toBe(40)
    expect(song.favorite).toBe(false)
    expect(song.deletedAt).toBeNull()
    expect(await store.getSong(song.id)).toEqual(song)
  })

  test('later profile changes do not alter existing songs', async () => {
    const song = await store.createSong('Hello')
    await store.saveProfile({ ...DEFAULT_PROFILE, fontSize: 50 })
    expect((await store.getSong(song.id))!.settings.fontSize).toBe(DEFAULT_PROFILE.fontSize)
  })

  test('saveSong bumps updatedAt', async () => {
    const song = await store.createSong('Hello')
    t = 2000
    const saved = await store.saveSong({ ...song, body: 'Bye' })
    expect(saved.updatedAt).toBe(2000)
    expect((await store.getSong(song.id))!.body).toBe('Bye')
  })

  test('deleteSong leaves a tombstone hidden from listSongs', async () => {
    const song = await store.createSong('Hello')
    t = 3000
    await store.deleteSong(song.id)
    expect((await store.listSongs()).map((s) => s.id)).not.toContain(song.id)
    expect(await store.getSong(song.id)).toBeUndefined()
    const tomb = (await store.exportAll()).songs.find((s) => s.id === song.id)!
    expect(tomb).toMatchObject({ deletedAt: 3000, updatedAt: 3000, body: '' })
  })
})

describe('setlists and skins', () => {
  test('save, list, delete setlist', async () => {
    const s = await store.saveSetlist({ id: 'L1', name: 'Tonight', songIds: ['a'], updatedAt: 0, deletedAt: null })
    expect(s.updatedAt).toBe(1000)
    expect(await store.listSetlists()).toHaveLength(1)
    await store.deleteSetlist('L1')
    expect(await store.listSetlists()).toHaveLength(0)
    expect((await store.exportAll()).setlists[0].deletedAt).toBe(1000)
  })

  test('save, list, delete skin', async () => {
    await store.saveSkin({ id: 'K1', name: 'Warm', overrides: { textColor: '#000' }, updatedAt: 0, deletedAt: null })
    expect((await store.getSkin('K1'))!.name).toBe('Warm')
    await store.deleteSkin('K1')
    expect(await store.listSkins()).toHaveLength(0)
    expect(await store.getSkin('K1')).toBeUndefined()
  })
})

describe('singletons', () => {
  test('app settings and device state persist', async () => {
    const app = await store.getAppSettings()
    await store.saveAppSettings({ ...app, accentColor: '#FF0000' })
    expect((await store.getAppSettings()).accentColor).toBe('#FF0000')
    expect((await store.getAppSettings()).updatedAt).toBe(1000)
    await store.saveDeviceState({ syncedVersions: { a: 1 }, lastExportAt: 5, wakeHintShown: true })
    expect(await store.getDeviceState()).toEqual({ syncedVersions: { a: 1 }, lastExportAt: 5, wakeHintShown: true })
  })
})

describe('exportAll / replaceAll', () => {
  test('round-trips', async () => {
    await store.createSong('One')
    await store.saveSetlist({ id: 'L1', name: 'X', songIds: [], updatedAt: 0, deletedAt: null })
    const data = await store.exportAll()
    const other = await openStore(`rt-${n++}`, () => t)
    await other.replaceAll(data)
    expect(await other.exportAll()).toEqual(data)
  })

  test('replaceAll removes records not in the data', async () => {
    const data = await store.exportAll()
    await store.createSong('Extra')
    await store.replaceAll(data)
    expect(await store.listSongs()).toHaveLength(1)
  })
})

describe('reactive proxies from the UI', () => {
  test('records holding Proxy objects are saved as plain data', async () => {
    const songIds = new Proxy(['a', 'b'], {})
    const saved = await store.saveSetlist({ id: 'P1', name: 'Proxy', songIds, updatedAt: 0, deletedAt: null })
    expect(saved.songIds).toEqual(['a', 'b'])
    expect((await store.getSetlist('P1'))!.songIds).toEqual(['a', 'b'])
    const settings = new Proxy({ ...DEFAULT_PROFILE }, {})
    await store.saveProfile(settings)
    const song = await store.createSong('x')
    await store.saveSong({ ...song, settings: new Proxy({ ...song.settings }, {}) })
    await store.saveSkin({ id: 'K', name: 'k', overrides: new Proxy({ textColor: '#000' }, {}), updatedAt: 0, deletedAt: null })
    const app = await store.getAppSettings()
    await store.saveAppSettings({ ...app, keyMap: new Proxy({ ...app.keyMap }, {}) })
    await store.saveDeviceState(new Proxy({ syncedVersions: {}, lastExportAt: null, wakeHintShown: true }, {}))
    expect((await store.getDeviceState()).wakeHintShown).toBe(true)
  })
})

describe('sample song across devices', () => {
  test('two fresh devices seed the same sample, so a backup merge does not duplicate it', async () => {
    const { mergeBackup, buildBackup } = await import('../../src/lib/sync/backup')
    const a = await openStore(`devA-${n++}`, () => 1000)
    const b = await openStore(`devB-${n++}`, () => 5000)
    const { merged } = mergeBackup(await b.exportAll(), buildBackup(await a.exportAll(), 1))
    expect(merged.songs.filter((s) => s.deletedAt === null)).toHaveLength(1)
  })

  test('the seeded sample is not pending on a fresh device', async () => {
    const { pendingCount } = await import('../../src/lib/sync/backup')
    expect(pendingCount(await store.exportAll(), await store.getDeviceState())).toBe(0)
  })
})
