<script lang="ts">
  import ConfirmDiscard from '../components/ConfirmDiscard.svelte'
  import FieldControl from '../components/FieldControl.svelte'
  import Icon from '../components/Icon.svelte'
  import SettingsPreview from '../components/SettingsPreview.svelte'
  import Toggle from '../components/Toggle.svelte'
  import { newId } from '../lib/db/store'
  import { navigate } from '../lib/router.svelte'
  import { FIELD_LABELS } from '../lib/settings/labels'
  import { resolveSettings } from '../lib/settings/resolve'
  import { SKIN_FIELDS, type Skin, type SkinField } from '../lib/settings/types'
  import { app, mutate, toast } from '../lib/state.svelte'

  let { skinId }: { skinId: string | 'new' } = $props()

  const existing = $derived(skinId === 'new' ? undefined : app.skins.find((k) => k.id === skinId))
  // svelte-ignore state_referenced_locally
  let name = $state(existing?.name ?? '')
  // svelte-ignore state_referenced_locally
  let overrides = $state<Skin['overrides']>({ ...(existing?.overrides ?? {}) })
  // svelte-ignore state_referenced_locally
  let apply = $state(existing ? app.settings.activeSkinId === existing.id : true)
  let confirmDelete = $state(false)
  let askDiscard = $state(false)
  // svelte-ignore state_referenced_locally
  const initial = JSON.stringify({ name, overrides, apply })
  const dirty = $derived(JSON.stringify({ name, overrides, apply }) !== initial)
  function leave() {
    if (dirty) askDiscard = true
    else navigate({ name: 'skins' })
  }

  const preview = $derived(resolveSettings(app.profile, { id: '', name, overrides, updatedAt: 0, deletedAt: null }))

  function toggleField(f: SkinField, on: boolean) {
    const next = { ...overrides }
    if (on) (next as Record<string, unknown>)[f] = app.profile[f]
    else delete next[f]
    overrides = next
  }

  async function save() {
    const id = existing?.id ?? newId()
    const skin: Skin = { id, name: name.trim() || 'New skin', overrides, updatedAt: 0, deletedAt: null }
    await mutate(async (s) => {
      await s.saveSkin(skin)
      const activeSkinId = apply ? id : app.settings.activeSkinId === id ? null : app.settings.activeSkinId
      if (activeSkinId !== app.settings.activeSkinId) await s.saveAppSettings({ ...app.settings, activeSkinId })
    })
    toast('Skin saved')
    navigate({ name: 'skins' }, true)
  }

  async function remove() {
    if (existing) {
      await mutate(async (s) => {
        await s.deleteSkin(existing.id)
        if (app.settings.activeSkinId === existing.id) await s.saveAppSettings({ ...app.settings, activeSkinId: null })
      })
    }
    navigate({ name: 'skins' }, true)
  }
</script>

<div class="screen">
  <div class="screen-header">
    <button onclick={leave} aria-label="Back"><Icon name="back" /></button>
    <h1>{skinId === 'new' ? 'New skin' : 'Edit skin'}</h1>
  </div>

  <SettingsPreview settings={preview} accent={app.settings.accentColor} />

  <div class="card gap">
    <div class="field">
      <label for="skin-name">Name</label>
      <input id="skin-name" bind:value={name} placeholder="New skin" />
    </div>
  </div>

  <div class="card gap">
    <div class="row">
      <div class="grow">
        <div class="title">Apply to all songs</div>
        <div class="meta">{apply ? 'On · overrides saved song settings' : 'Off · using saved song settings'}</div>
      </div>
      <Toggle label="Apply to all songs" checked={apply} onChange={(v) => (apply = v)} />
    </div>
  </div>

  <div class="section-title">Override only</div>
  <p class="subtle">Choose what this skin changes.</p>
  <div class="card">
    {#each SKIN_FIELDS as f (f)}
      {@const on = f in overrides}
      <div class="override" class:on>
        <label class="check">
          <input type="checkbox" checked={on} onchange={(e) => toggleField(f, e.currentTarget.checked)} />
          <span class="box"><Icon name="check" size={18} /></span>
          <span class="grow">{FIELD_LABELS[f]}</span>
          {#if !on}<span class="subtle">Song setting</span>{/if}
        </label>
        {#if on}
          <FieldControl field={f} value={overrides[f] ?? app.profile[f]} onChange={(v) => (overrides = { ...overrides, [f]: v })} />
        {/if}
      </div>
    {/each}
  </div>

  <p class="note"><strong>Your songs stay exactly as you saved them.</strong><br /><span class="subtle">Turn a skin off to restore each song's settings. Unchecked values always use the song's own settings.</span></p>

  {#if existing}
    {#if confirmDelete}
      <div class="row card">
        <span class="grow">Delete this skin?</span>
        <button class="btn-secondary" onclick={() => (confirmDelete = false)}>Cancel</button>
        <button class="btn-secondary btn-danger" onclick={remove}>Delete</button>
      </div>
    {:else}
      <button class="row card btn-danger" onclick={() => (confirmDelete = true)}><Icon name="trash" size={22} /><span class="grow">Delete skin</span></button>
    {/if}
  {/if}
</div>

<div class="bottom-actions">
  <button class="btn-primary" onclick={save}>Save skin</button>
</div>

<ConfirmDiscard open={askDiscard} onKeep={() => (askDiscard = false)} onDiscard={() => navigate({ name: 'skins' }, true)} onSave={() => { askDiscard = false; void save() }} />

<style>
  .gap { margin-top: 16px; }
  .override + .override { border-top: 1px solid var(--line); }
  .check { display: flex; align-items: center; gap: 14px; min-height: 56px; padding: 8px 16px; font-size: 17px; cursor: pointer; }
  .check input { position: absolute; opacity: 0; pointer-events: none; }
  .box {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    border: 1.5px solid #5a5b60;
    display: grid;
    place-items: center;
    color: transparent;
  }
  .on .box { background: var(--accent); border-color: var(--accent); color: #000; }
  .note { margin: 20px 4px; line-height: 1.5; }
</style>
