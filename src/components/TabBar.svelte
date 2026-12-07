<script lang="ts">
  import { navigate } from '../lib/router.svelte'
  import { pendingCount } from '../lib/sync/backup'
  import { app, session } from '../lib/state.svelte'
  import Icon from './Icon.svelte'
  import Sheet from './Sheet.svelte'
  import SyncPanel from './SyncPanel.svelte'
  let { current }: { current: 'library' | 'skins' | 'settings' } = $props()
  const pending = $derived(pendingCount(app, app.device))
</script>

<nav class="tabbar">
  <button class:active={current === 'library'} onclick={() => navigate({ name: 'library' })}>
    <Icon name="list" size={26} /><span>Library</span>
  </button>
  <button class:active={current === 'skins'} onclick={() => navigate({ name: 'skins' })}>
    <Icon name="layers" size={26} /><span>Skins</span>
  </button>
  <button class:active={session.syncOpen} onclick={() => (session.syncOpen = true)}>
    <span class="icon">
      <Icon name="sync" size={26} />
      {#if pending}<span class="badge" aria-label="{pending} not synced">{pending > 99 ? '99+' : pending}</span>{/if}
    </span>
    <span>Sync</span>
  </button>
  <button class:active={current === 'settings'} onclick={() => navigate({ name: 'settings', songId: null })}>
    <Icon name="sliders" size={26} /><span>Settings</span>
  </button>
</nav>

<!-- Sync opens from the bottom, over whatever screen is showing. -->
<Sheet open={session.syncOpen} onClose={() => (session.syncOpen = false)}>
  <div class="sync-sheet">
    <div class="sheet-title">Sync & backup</div>
    <SyncPanel />
    <button class="btn-secondary done" onclick={() => (session.syncOpen = false)}>Done</button>
  </div>
</Sheet>

<style>
  .tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    justify-content: space-around;
    padding: 6px var(--safe-right) max(6px, calc(var(--safe-bottom) - 14px)) var(--safe-left);
    background: var(--bg);
    border-top: 1px solid var(--line);
    z-index: 20;
  }
  .tabbar button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 4px 8px;
    min-width: 64px;
    color: var(--text-2);
    font-size: 12px;
    font-weight: 500;
  }
  .tabbar button.active { color: var(--accent); }
  .icon { position: relative; display: grid; }
  .badge {
    position: absolute;
    top: -4px;
    left: 18px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 9px;
    background: var(--accent);
    color: var(--on-accent);
    font-size: 11px;
    font-weight: 700;
    line-height: 18px;
    text-align: center;
  }
  .sync-sheet { display: flex; flex-direction: column; gap: 10px; }
  .sheet-title { font-size: 13px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-2); padding: 4px 4px 0; }
  .sync-sheet :global(.card) { background: var(--card-2); }
  .done { width: 100%; min-height: 52px; }
</style>
