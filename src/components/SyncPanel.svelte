<script lang="ts">
  import { pendingCount } from '../lib/sync/backup'
  import { receiveBackup, sendBackup } from '../lib/sync/actions'
  import { app, toast } from '../lib/state.svelte'
  import Icon from './Icon.svelte'

  let busy = $state(false)
  let fileInput: HTMLInputElement
  const pending = $derived(pendingCount(app, app.device))
  const last = $derived(app.device.lastExportAt ? new Date(app.device.lastExportAt).toLocaleString() : 'never')

  async function send() {
    busy = true
    try {
      const r = await sendBackup()
      toast(r === 'cancelled' ? 'Sync cancelled' : r === 'shared' ? 'Backup sent' : 'Backup downloaded')
    } catch (e) {
      toast(`Could not send: ${(e as Error).message}`)
    } finally {
      busy = false
    }
  }

  async function receive(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    busy = true
    try {
      const s = await receiveBackup(file)
      toast(`${s.added} new, ${s.updated} updated, ${s.removed} removed`)
    } catch (err) {
      toast((err as Error).message)
    } finally {
      busy = false
    }
  }
</script>

<div class="section-title" id="sync">Sync & backup</div>
<div class="card">
  <div class="status">
    <Icon name="sync" size={22} />
    <div class="grow">
      <div>{pending ? `${pending} change${pending === 1 ? '' : 's'} not synced` : 'Everything synced'}</div>
      <div class="subtle">Last sent: {last}</div>
    </div>
  </div>
  <button class="row" onclick={send} disabled={busy}>
    <Icon name="share" size={22} />
    <span class="grow">
      <span class="title">Send to iCloud</span>
      <span class="meta">Save in Files › iCloud Drive › Top Music and replace the old file.</span>
    </span>
  </button>
  <button class="row" onclick={() => fileInput.click()} disabled={busy}>
    <Icon name="file" size={22} />
    <span class="grow">
      <span class="title">Receive from iCloud</span>
      <span class="meta">Pick top-music-backup.json. The newest version of each song wins.</span>
    </span>
  </button>
</div>

<input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={receive} />

<style>
  .status { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-bottom: 1px solid var(--line); }
  .grow { display: flex; flex-direction: column; }
  .row { align-items: flex-start; padding: 14px 16px; }
  .row .meta { font-size: 13px; line-height: 1.35; }
  .row:disabled { opacity: 0.5; }
</style>
