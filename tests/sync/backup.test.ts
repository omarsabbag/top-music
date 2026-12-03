import { describe, expect, test } from 'vitest'
import type { BackupData, DeviceState, Song } from '../../src/lib/db/types'
import { DEFAULT_KEYMAP } from '../../src/lib/input/keys'
import { DEFAULT_PROFILE } from '../../src/lib/settings/types'
import { BackupError, buildBackup, isPending, mergeBackup, pendingCount } from '../../src/lib/sync/backup'
import { readJsonFile } from '../../src/lib/sync/files'

const song = (id: string, updatedAt: number, extra: Partial<Song> = {}): Song => ({
  id,
  body: `{title: ${id}}`,
  settings: DEFAULT_PROFILE,
  favorite: false,
  createdAt: 0,
  updatedAt,
  deletedAt: null,
  ...extra,
})

const data = (songs: Song[], extra: Partial<BackupData> = {}): BackupData => ({
  songs,
  setlists: [],
  skins: [],
  defaultProfile: { settings: DEFAULT_PROFILE, updatedAt: 1 },
  appSettings: { accentColor: '#D4F55A', activeSkinId: null, keyMap: DEFAULT_KEYMAP, updatedAt: 1 },
  ...extra,
})

const file = (d: BackupData, exportedAt = 99) => buildBackup(d, exportedAt)

describe('buildBackup', () => {
  test('wraps data with app id and schema version', () => {
    const b = buildBackup(data([song('a', 1)]), 123)
    expect(b).toMatchObject({ app: 'top-music', schemaVersion: 1, exportedAt: 123 })
    expect(b.songs).toHaveLength(1)
  })
})

describe('mergeBackup', () => {
  test('newer incoming replaces older local', () => {
    const r = mergeBackup(data([song('a', 1)]), file(data([song('a', 5, { body: 'new' })])))
    expect(r.merged.songs).toEqual([song('a', 5, { body: 'new' })])
    expect(r.summary).toEqual({ added: 0, updated: 1, removed: 0 })
  })

  test('older incoming is ignored', () => {
    const r = mergeBackup(data([song('a', 5, { body: 'mine' })]), file(data([song('a', 1)])))
    expect(r.merged.songs[0].body).toBe('mine')
    expect(r.summary).toEqual({ added: 0, updated: 0, removed: 0 })
    expect(r.fromFile).not.toHaveProperty('a')
  })

  test('unknown incoming id is added', () => {
    const r = mergeBackup(data([song('a', 1)]), file(data([song('b', 2)])))
    expect(r.merged.songs.map((s) => s.id).sort()).toEqual(['a', 'b'])
    expect(r.summary.added).toBe(1)
    expect(r.fromFile.b).toBe(2)
  })

  test('newer incoming tombstone removes a live local song', () => {
    const r = mergeBackup(data([song('a', 1)]), file(data([song('a', 5, { deletedAt: 5, body: '' })])))
    expect(r.merged.songs[0].deletedAt).toBe(5)
    expect(r.summary.removed).toBe(1)
  })

  test('local song edited after the incoming tombstone is kept', () => {
    const r = mergeBackup(data([song('a', 9)]), file(data([song('a', 5, { deletedAt: 5 })])))
    expect(r.merged.songs[0].deletedAt).toBeNull()
    expect(r.summary.removed).toBe(0)
  })

  test('unknown tombstone is stored but not counted', () => {
    const r = mergeBackup(data([]), file(data([song('z', 3, { deletedAt: 3 })])))
    expect(r.merged.songs).toHaveLength(1)
    expect(r.summary).toEqual({ added: 0, updated: 0, removed: 0 })
  })

  test('equal versions count as in sync', () => {
    const r = mergeBackup(data([song('a', 4)]), file(data([song('a', 4)])))
    expect(r.fromFile.a).toBe(4)
    expect(r.summary).toEqual({ added: 0, updated: 0, removed: 0 })
  })

  test('setlists and skins merge the same way and count in the summary', () => {
    const local = data([], { setlists: [{ id: 'L', name: 'old', songIds: [], updatedAt: 1, deletedAt: null }] })
    const incoming = data([], {
      setlists: [{ id: 'L', name: 'new', songIds: [], updatedAt: 2, deletedAt: null }],
      skins: [{ id: 'K', name: 'Warm', overrides: {}, updatedAt: 2, deletedAt: null }],
    })
    const r = mergeBackup(local, file(incoming))
    expect(r.merged.setlists[0].name).toBe('new')
    expect(r.merged.skins).toHaveLength(1)
    expect(r.summary).toEqual({ added: 1, updated: 1, removed: 0 })
  })

  test('profile and app settings: newest wins', () => {
    const local = data([])
    const incoming = data([], {
      defaultProfile: { settings: { ...DEFAULT_PROFILE, fontSize: 40 }, updatedAt: 9 },
      appSettings: { accentColor: '#FF8A00', activeSkinId: null, keyMap: DEFAULT_KEYMAP, updatedAt: 0 },
    })
    const r = mergeBackup(local, file(incoming))
    expect(r.merged.defaultProfile.settings.fontSize).toBe(40)
    expect(r.merged.appSettings.accentColor).toBe('#D4F55A')
  })

  test.each([
    [null],
    ['text'],
    [{ app: 'x', schemaVersion: 1 }],
    [{ app: 'top-music', schemaVersion: 1 }],
    [{ app: 'top-music', schemaVersion: 1, songs: 'nope', setlists: [], skins: [] }],
  ])('rejects invalid backup %#', (bad) => {
    expect(() => mergeBackup(data([]), bad)).toThrow(BackupError)
  })

  test('rejects a backup from a newer app version', () => {
    expect(() => mergeBackup(data([]), { ...file(data([])), schemaVersion: 2 })).toThrow('newer')
  })
})

describe('pending', () => {
  const device = (v: Record<string, number>): DeviceState => ({ syncedVersions: v, lastExportAt: null, wakeHintShown: false })
  test('unseen id is pending', () => expect(isPending({ id: 'a', updatedAt: 1 }, device({}))).toBe(true))
  test('synced version is not pending', () => expect(isPending({ id: 'a', updatedAt: 1 }, device({ a: 1 }))).toBe(false))
  test('changed after sync is pending', () => expect(isPending({ id: 'a', updatedAt: 2 }, device({ a: 1 }))).toBe(true))
  test('pendingCount includes tombstones across collections', () => {
    const d = data([song('a', 1), song('b', 2, { deletedAt: 2 })], {
      setlists: [{ id: 'L', name: '', songIds: [], updatedAt: 3, deletedAt: null }],
    })
    expect(pendingCount(d, device({ a: 1 }))).toBe(2)
  })
})

describe('readJsonFile', () => {
  test('invalid JSON → BackupError', async () => {
    await expect(readJsonFile(new File(['{oops'], 'b.json'))).rejects.toBeInstanceOf(BackupError)
  })
  test('valid JSON parses', async () => {
    await expect(readJsonFile(new File(['{"a":1}'], 'b.json'))).resolves.toEqual({ a: 1 })
  })
})
