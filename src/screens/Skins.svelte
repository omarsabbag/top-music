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
        <!-- Name gets the full width on top; what the skin changes and Duplicate sit underneath. -->
        <div class="skin">
          <button class="swatch" style:background={skin.overrides.backgroundColor ?? '#000'} style:color={skin.overrides.textColor ?? '#fff'} onclick={() => navigate({ name: 'skinEdit', skinId: skin.id })} aria-label="Edit {skin.name}">Aa</button>
          <button class="name" onclick={() => navigate({ name: 'skinEdit', skinId: skin.id })}>{skin.name}</button>
          <span class="toggle"><Toggle label="Apply {skin.name} to all songs" checked={app.settings.activeSkinId === skin.id} onChange={(on) => setActive(skin, on)} /></span>
          <button class="meta" onclick={() => navigate({ name: 'skinEdit', skinId: skin.id })}>{summary(skin)}</button>
          <button class="dup" onclick={() => duplicate(skin)} aria-label="Duplicate {skin.name}" title="Duplicate"><Icon name="copy" size={18} /> Duplicate</button>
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
  .skin {
    display: grid;
    grid-template-columns: 44px 1fr auto;
    grid-template-areas: 'swatch name toggle' 'swatch meta dup';
    column-gap: 12px;
    align-items: center;
    padding: 12px 14px;
  }
  .skin + .skin { border-top: 1px solid var(--line); }
  .swatch { grid-area: swatch; align-self: start; }
  .name {
    grid-area: name;
    text-align: left;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.25;
    min-height: 0;
    padding: 4px 0;
    overflow-wrap: anywhere;
  }
  .toggle { grid-area: toggle; display: flex; justify-content: flex-end; }
  .meta {
    grid-area: meta;
    text-align: left;
    color: var(--text-2);
    font-size: 13px;
    line-height: 1.35;
    min-height: 0;
  }
  .dup {
    grid-area: dup;
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    color: var(--text-2);
    font-size: 13px;
    min-height: 32px;
    min-width: 0;
  }
  .empty { margin-top: 16px; padding: 20px; text-align: center; }
  .empty p { margin: 0 0 12px; color: var(--text-2); }
</style>
