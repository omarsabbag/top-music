import { mutate, app, db, reload } from '../state.svelte'
import { buildBackup, mergeBackup, versionsOf, type MergeSummary } from './backup'
import { exportBackupFile, readJsonFile, type ShareResult } from './files'

export const REMINDER_DAYS = 14

/** Sends everything as one backup file. Marks all records as synced unless cancelled. */
export async function sendBackup(opts: { download?: boolean } = {}, now = Date.now()): Promise<ShareResult> {
  const data = await db().exportAll()
  const result = await exportBackupFile(buildBackup(data, now), opts)
  if (result === 'shared' || result === 'downloaded') {
    await mutate((s) => s.saveDeviceState({ ...app.device, syncedVersions: versionsOf(data), lastExportAt: now }))
  }
  return result
}

/** Merges a backup file into this device. Throws BackupError without changing anything. */
export async function receiveBackup(file: File): Promise<MergeSummary> {
  const json = await readJsonFile(file)
  const local = await db().exportAll()
  const { merged, summary, fromFile } = mergeBackup(local, json)
  await db().replaceAll(merged)
  await db().saveDeviceState({ ...app.device, syncedVersions: { ...app.device.syncedVersions, ...fromFile } })
  await reload()
  return summary
}

export function needsReminder(pendingUpdatedAts: number[], lastExportAt: number | null, now = Date.now()): boolean {
  if (!pendingUpdatedAts.length) return false
  const limit = REMINDER_DAYS * 86_400_000
  if (lastExportAt !== null) return now - lastExportAt > limit
  return now - Math.min(...pendingUpdatedAts) > limit
}
