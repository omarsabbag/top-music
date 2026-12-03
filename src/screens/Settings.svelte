<script lang="ts">
  import ColorField from '../components/ColorField.svelte'
  import FieldControl from '../components/FieldControl.svelte'
  import Icon from '../components/Icon.svelte'
  import SettingsPreview from '../components/SettingsPreview.svelte'
  import TabBar from '../components/TabBar.svelte'
  import type { Snippet } from 'svelte'
  import { setMeta } from '../lib/chordpro/meta'
  import { parseSong } from '../lib/chordpro/parse'
  import { songTitle } from '../lib/library/order'
  import { navigate } from '../lib/router.svelte'
  import { FIELD_LABELS } from '../lib/settings/labels'
  import { ACCENT_COLORS } from '../lib/settings/palettes'
  import { resolveSettings } from '../lib/settings/resolve'
  import { DEFAULT_PROFILE, type DisplaySettings } from '../lib/settings/types'
  import { activeSkin, app, mutate, toast } from '../lib/state.svelte'
  import { formatDuration, parseDuration } from '../lib/time/duration'

  let { songId, syncSection }: { songId: string | null; syncSection?: Snippet } = $props()

  const song = $derived(songId ? app.songs.find((s) => s.id === songId) : undefined)
  // svelte-ignore state_referenced_locally
  let tab = $state<'default' | 'song'>(songId ? 'song' : 'default')

  // Drafts: edits apply only on Save.
  // svelte-ignore state_referenced_locally
  let profileDraft = $state<DisplaySettings>({ ...app.profile })
  // svelte-ignore state_referenced_locally
  let songDraft = $state<DisplaySettings>({ ...(song?.settings ?? DEFAULT_PROFILE) })
  // svelte-ignore state_referenced_locally
  let scrollText = $state(song ? fmt(parseSong(song.body).meta.scrollDuration) : '')

  function fmt(sec: number | undefined) {
    return sec ? formatDuration(sec) : ''
  }

  const skin = $derived(activeSkin())
  const draft = $derived(tab === 'song' ? songDraft : profileDraft)
  const scrollError = $derived(scrollText.trim() !== '' && parseDuration(scrollText) === null)
  const songDuration = $derived(song ? parseSong(song.body).meta.duration : undefined)

  function set<K extends keyof DisplaySettings>(field: K, value: DisplaySettings[K]) {
    if (tab === 'song') songDraft = { ...songDraft, [field]: value }
    else profileDraft = { ...profileDraft, [field]: value }
  }

  const fields: (keyof DisplaySettings)[] = ['fontFamily', 'fontSize', 'textColor', 'backgroundColor', 'chordColor', 'showChords']
  const motion: (keyof DisplaySettings)[] = ['brightness', 'speedAdjust']

  async function save() {
    if (tab === 'default') {
      await mutate((s) => s.saveProfile(profileDraft))
      toast('Default profile saved')
      return
    }
    if (!song) return
    if (scrollError) return toast('Scroll time must be m:ss')
    const t = scrollText.trim()
    const body = setMeta(song.body, 'x_scroll_duration', t === '' ? null : t)
    await mutate((s) => s.saveSong({ ...song, settings: songDraft, body }))
    toast('Song settings saved')
  }

  function resetSong() {
    songDraft = { ...app.profile }
    toast('Reset to Default — tap Save to keep it')
  }

  async function setAccent(c: string) {
    await mutate((s) => s.saveAppSettings({ ...app.settings, accentColor: c }))
  }

  function back() {
    if (songId && history.length > 1) history.back()
    else navigate({ name: 'library' })
  }

  const overridden = $derived(skin ? (Object.keys(skin.overrides) as (keyof DisplaySettings)[]) : [])
</script>

<div class="screen">
  <div class="screen-header">
    {#if songId}<button onclick={back} aria-label="Back"><Icon name="back" /></button>{/if}
    <h1>Settings</h1>
  </div>

  {#if song}
    <div class="segmented">
      <button class:active={tab === 'default'} onclick={() => (tab = 'default')}>Default profile</button>
      <button class:active={tab === 'song'} onclick={() => (tab = 'song')}>This song</button>
    </div>
  {/if}

  {#if tab === 'song' && song}
    <h2>{songTitle(song)}</h2>
    <p class="subtle">Changes stay with this song. Other songs won't change.</p>
  {:else}
    <h2>Start with your sound</h2>
    <p class="subtle">Every new song starts here. Existing songs stay unchanged.</p>
  {/if}

  {#if skin && overridden.length}
    <p class="skin-note">
      Skin “{skin.name}” is on and overrides {overridden.map((f) => FIELD_LABELS[f].toLowerCase()).join(', ')}.
      <button class="link" onclick={() => navigate({ name: 'skins' })}>Manage skins</button>
    </p>
  {/if}

  <div class="preview"><SettingsPreview settings={tab === 'song' ? resolveSettings(draft, skin) : draft} accent={app.settings.accentColor} /></div>

  <div class="card">
    {#each fields as f (f)}
      <div class="cell"><FieldControl field={f} value={draft[f]} onChange={(v) => set(f, v as never)} /></div>
    {/each}
  </div>

  <div class="card gap">
    {#each motion as f (f)}
      <div class="cell"><FieldControl field={f} value={draft[f]} onChange={(v) => set(f, v as never)} /></div>
    {/each}
    {#if tab === 'song' && song}
      <div class="cell scroll">
        <label for="scroll-time">Scroll time</label>
        <input id="scroll-time" inputmode="numeric" bind:value={scrollText} placeholder={songDuration ? formatDuration(songDuration) : '3:30'} />
      </div>
      <p class="hint" class:error={scrollError}>
        {scrollError ? 'Use m:ss, e.g. 3:58' : 'From tapping play to the end of the lyrics. Empty uses the song duration.'}
      </p>
    {/if}
  </div>

  {#if tab === 'song' && song}
    <button class="link reset" onclick={resetSong}>Reset this song to Default</button>
  {:else}
    <div class="section-title">App</div>
    <div class="card">
      <div class="cell stack">
        <span>Interface color</span>
        <ColorField label="Interface color" value={app.settings.accentColor} presets={ACCENT_COLORS} onChange={setAccent} />
      </div>
      <button class="cell row" onclick={() => navigate({ name: 'pedal' })}>
        <span class="grow">Touch & pedal controls</span><Icon name="chevron" size={20} />
      </button>
    </div>
    {#if syncSection}{@render syncSection()}{/if}
  {/if}
</div>

<div class="bottom-actions" class:above-tabs={!songId}>
  <button class="btn-primary" onclick={save}>{tab === 'song' ? 'Save song settings' : 'Save Default profile'}</button>
</div>

{#if !songId}<TabBar current="settings" />{/if}

<style>
  .segmented { margin-bottom: 20px; }
  h2 { margin: 0 0 4px; font-size: 20px; font-weight: 600; }
  .preview { margin: 16px 0; }
  .card > .cell + .cell { border-top: 1px solid var(--line); }
  .gap { margin-top: 16px; }
  .stack { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; font-size: 17px; }
  .row { font-size: 17px; }
  .scroll { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; font-size: 17px; }
  .scroll input {
    width: 90px;
    text-align: right;
    background: var(--card-2);
    border: 0;
    border-radius: 10px;
    padding: 8px 10px;
    font-size: 17px;
  }
  .hint { color: var(--text-2); font-size: 13px; margin: 0; padding: 0 16px 14px; }
  .hint.error { color: var(--danger); }
  .link { color: var(--accent); font-size: 16px; min-height: 0; min-width: 0; }
  .reset { margin: 16px 4px; }
  .skin-note { background: var(--card); border-radius: 12px; padding: 10px 14px; font-size: 14px; color: var(--text-2); }
  .bottom-actions.above-tabs { bottom: calc(58px + max(6px, calc(var(--safe-bottom) - 14px))); background: none; }
  .screen { padding-bottom: calc(180px + var(--safe-bottom)); }
</style>
