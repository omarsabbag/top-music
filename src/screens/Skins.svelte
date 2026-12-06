<script lang="ts">
  import Icon from '../components/Icon.svelte'
  import TabBar from '../components/TabBar.svelte'
  import Toggle from '../components/Toggle.svelte'
  import { navigate } from '../lib/router.svelte'
  import { FIELD_LABELS } from '../lib/settings/labels'
  import type { DisplaySettings, Skin } from '../lib/settings/types'
  import { newId } from '../lib/db/store'
  import { copyName } from '../lib/settings/skins'
  import { app, mutate, toast } from '../lib/state.svelte'

  async function setActive(skin: Skin, on: boolean) {
    await mutate((s) => s.saveAppSettings({ ...app.settings, activeSkinId: on ? skin.id : null }))
  }
  async function duplicate(skin: Skin) {
    const copy: Skin = { id: newId(), name: copyName(skin.name, app.skins.map((k) => k.name)), overrides: { ...skin.overrides }, updatedAt: 0, deletedAt: null }
    await mutate((s) => s.saveSkin(copy))
    toast(`Created “${copy.name}”`)
  }
  const summary = (skin: Skin) =>
    (Object.keys(skin.overrides) as (keyof DisplaySettings)[]).map((f) => FIELD_LABELS[f]).join(' · ') || 'Changes nothing yet'
</script>

<div class="screen">
  <div class="screen-header">
    <h1>Skins</h1>
    <button onclick={() => navigate({ name: 'skinEdit', skinId: 'new' })} aria-label="New skin"><Icon name="plus" /></button>
  </div>
  <p class="subtle">A temporary layer over every song. Turn a skin off to restore each song's own settings.</p>

  {#if app.skins.length}
    <div class="card list">
      {#each app.skins as skin (skin.id)}
        <div class="row">
          <button class="swatch" style:background={skin.overrides.backgroundColor ?? '#000'} style:color={skin.overrides.textColor ?? '#fff'} onclick={() => navigate({ name: 'skinEdit', skinId: skin.id })} aria-label="Edit {skin.name}">Aa</button>
          <button class="grow info" onclick={() => navigate({ name: 'skinEdit', skinId: skin.id })}>
            <div class="title">{skin.name}</div>
            <div class="meta">{summary(skin)}</div>
          </button>
          <button class="dup" onclick={() => duplicate(skin)} aria-label="Duplicate {skin.name}" title="Duplicate"><Icon name="copy" size={20} /></button>
          <Toggle label="Apply {skin.name} to all songs" checked={app.settings.activeSkinId === skin.id} onChange={(on) => setActive(skin, on)} />
        </div>
      {/each}
    </div>
  {:else}
    <div class="empty card">
      <p>No skins yet.</p>
      <button class="btn-secondary" onclick={() => navigate({ name: 'skinEdit', skinId: 'new' })}>Create a skin</button>
    </div>
  {/if}
</div>

<TabBar current="skins" />

<style>
  .list { margin-top: 16px; }
  .swatch {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    border: 1px solid var(--line);
    font-weight: 600;
  }
  .info { text-align: left; min-width: 0; }
  .dup { color: var(--text-2); display: grid; place-items: center; min-width: 40px; }
  .empty { margin-top: 16px; padding: 20px; text-align: center; }
  .empty p { margin: 0 0 12px; color: var(--text-2); }
</style>
