import type { BackupData, DeviceState } from '../db/types'

export const BACKUP_FILE_NAME = 'top-music-backup.json'
export const SCHEMA_VERSION = 1

export type BackupFile = { app: 'top-music'; schemaVersion: 1; exportedAt: number } & BackupData

export class BackupError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupError'
  }
}

type Rec = { id: string; updatedAt: number; deletedAt: number | null }
export type MergeSummary = { added: number; updated: number; removed: number }

export function buildBackup(data: BackupData, now: number): BackupFile {
  return { app: 'top-music', schemaVersion: 1, exportedAt: now, ...data }
}

function validate(input: unknown): BackupFile {
  const f = input as Partial<BackupFile> | null
  if (!f || typeof f !== 'object' || f.app !== 'top-music') throw new BackupError('Not a Top Music backup')
  if (typeof f.schemaVersion !== 'number') throw new BackupError('Not a Top Music backup')
  if (f.schemaVersion > SCHEMA_VERSION) throw new BackupError('Backup from a newer app version — update the app first')
  for (const key of ['songs', 'setlists', 'skins'] as const) {
    if (!Array.isArray(f[key])) throw new BackupError('Backup file is damaged')
    for (const r of f[key] as unknown[]) {
      const rec = r as Partial<Rec>
      if (!rec || typeof rec.id !== 'string' || typeof rec.updatedAt !== 'number') throw new BackupError('Backup file is damaged')
    }
  }
  if (!f.defaultProfile || !f.appSettings) throw new BackupError('Backup file is damaged')
  return f as BackupFile
}

function mergeList<T extends Rec>(local: T[], incoming: T[], summary: MergeSummary, fromFile: Record<string, number>): T[] {
  const out = new Map(local.map((r) => [r.id, r]))
  for (const inc of incoming) {
    const cur = out.get(inc.id)
    if (!cur) {
      out.set(inc.id, inc)
      if (inc.deletedAt === null) summary.added++
      fromFile[inc.id] = inc.updatedAt
    } else if (inc.updatedAt > cur.updatedAt) {
      out.set(inc.id, inc)
      if (inc.deletedAt !== null && cur.deletedAt === null) summary.removed++
      else if (inc.deletedAt === null && cur.deletedAt !== null) summary.added++
      else if (inc.deletedAt === null) summary.updated++
      fromFile[inc.id] = inc.updatedAt
    } else if (inc.updatedAt === cur.updatedAt) {
      fromFile[inc.id] = inc.updatedAt
    }
  }
  return [...out.values()]
}

export function mergeBackup(
  local: BackupData,
  incoming: unknown,
): { merged: BackupData; summary: MergeSummary; fromFile: Record<string, number> } {
  const file = validate(incoming)
  const summary: MergeSummary = { added: 0, updated: 0, removed: 0 }
  const fromFile: Record<string, number> = {}
  const newest = <T extends { updatedAt: number }>(a: T, b: T) => (b.updatedAt > a.updatedAt ? b : a)
  return {
    merged: {
      songs: mergeList(local.songs, file.songs, summary, fromFile),
      setlists: mergeList(local.setlists, file.setlists, summary, fromFile),
      skins: mergeList(local.skins, file.skins, summary, fromFile),
      defaultProfile: newest(local.defaultProfile, file.defaultProfile),
      appSettings: newest(local.appSettings, file.appSettings),
    },
    summary,
    fromFile,
  }
}

export function isPending(item: { id: string; updatedAt: number }, device: DeviceState): boolean {
  return device.syncedVersions[item.id] !== item.updatedAt
}

export function pendingIdSet(data: Pick<BackupData, 'songs' | 'setlists' | 'skins'>, device: DeviceState): Set<string> {
  const ids = new Set<string>()
  for (const list of [data.songs, data.setlists, data.skins] as Rec[][])
    for (const r of list) if (isPending(r, device)) ids.add(r.id)
  return ids
}

export function pendingCount(data: Pick<BackupData, 'songs' | 'setlists' | 'skins'>, device: DeviceState): number {
  return pendingIdSet(data, device).size
}

/** Every record's current version — what the device holds right after a send. */
export function versionsOf(data: Pick<BackupData, 'songs' | 'setlists' | 'skins'>): Record<string, number> {
  const v: Record<string, number> = {}
  for (const list of [data.songs, data.setlists, data.skins] as Rec[][]) for (const r of list) v[r.id] = r.updatedAt
  return v
}
