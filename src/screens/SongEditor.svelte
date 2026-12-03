<script lang="ts">
  import ConfirmDiscard from '../components/ConfirmDiscard.svelte'
  import Icon from '../components/Icon.svelte'
  import LyricsView from '../components/LyricsView.svelte'
  import { setMeta, type MetaKey } from '../lib/chordpro/meta'
  import { parseSong } from '../lib/chordpro/parse'
  import type { Song } from '../lib/db/types'
  import { navigate } from '../lib/router.svelte'
  import { exportSongFile, readSongFiles, SONG_FILE_ACCEPT } from '../lib/sync/files'
  import { activeSkin, app, mutate, toast } from '../lib/state.svelte'
  import { resolveSettings } from '../lib/settings/resolve'
  import { formatDuration, parseDuration } from '../lib/time/duration'

  let { songId }: { songId: string | 'new' } = $props()

  const existing = $derived(songId === 'new' ? undefined : app.songs.find((s) => s.id === songId))
  // Editor works on a draft copy; the route is keyed by songId, so initial values are enough.
  // svelte-ignore state_referenced_locally
  let body = $state(existing?.body ?? '')
  // svelte-ignore state_referenced_locally
  let favorite = $state(existing?.favorite ?? false)
  let preview = $state(false)
  let askDiscard = $state(false)
  let confirmDelete = $state(false)
  let fileInput: HTMLInputElement

  const parsed = $derived(parseSong(body))
  const meta = $derived(parsed.meta)

  // Duration fields keep raw text so half-typed values are not rejected mid-typing.
  // svelte-ignore state_referenced_locally
  let durationText = $state(meta.duration ? formatDuration(meta.duration) : '')
  // svelte-ignore state_referenced_locally
  let scrollText = $state(meta.scrollDuration ? formatDuration(meta.scrollDuration) : '')
  // svelte-ignore state_referenced_locally
  const initial = { body, favorite, durationText, scrollText }
  const dirty = $derived(
    body !== initial.body || favorite !== initial.favorite || durationText !== initial.durationText || scrollText !== initial.scrollText,
  )
  function leave() {
    if (dirty) askDiscard = true
    else navigate({ name: 'library' })
  }

  const durationError = $derived(durationText.trim() !== '' && parseDuration(durationText) === null)
  const scrollError = $derived(scrollText.trim() !== '' && parseDuration(scrollText) === null)

  function setField(key: MetaKey, value: string) {
    body = setMeta(body, key, value.trim() === '' ? null : value.trim())
  }

  function commitDuration(key: 'duration' | 'x_scroll_duration', text: string) {
    const t = text.trim()
    if (t === '') setField(key, '')
    else if (parseDuration(t) !== null) setField(key, t)
  }

  async function paste() {
    try {
      const text = await navigator.clipboard.readText()
      if (!text) return toast('Clipboard is empty')
      body = body.trim() ? `${body.replace(/\s+$/, '')}\n${text}` : text
      syncDurationFields()
    } catch {
      toast('Paste is blocked here — long-press the text box and choose Paste')
    }
  }

  async function importFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    ;[body] = await readSongFiles([file])
    syncDurationFields()
  }

  function syncDurationFields() {
    const m = parseSong(body).meta
    durationText = m.duration ? formatDuration(m.duration) : ''
    scrollText = m.scrollDuration ? formatDuration(m.scrollDuration) : ''
  }

  async function save() {
    if (durationError || scrollError) return toast('Fix the time fields (m:ss)')
    // iOS does not blur a field when a button is tapped: commit typed times here too.
    commitDuration('duration', durationText)
    commitDuration('x_scroll_duration', scrollText)
    let saved: Song
    if (existing) {
      saved = await mutate((s) => s.saveSong({ ...existing, body, favorite }))
    } else {
      saved = await mutate(async (s) => {
        const created = await s.createSong(body)
        return favorite ? s.saveSong({ ...created, favorite }) : created
      })
    }
    toast('Saved')
    navigate({ name: 'library' }, true)
    return saved
  }

  async function remove() {
    if (existing) await mutate((s) => s.deleteSong(existing.id))
    navigate({ name: 'library' }, true)
  }

  const previewSettings = $derived(
    resolveSettings(existing?.settings ?? app.profile, activeSkin()),
  )
</script>

<div class="screen">
  <div class="screen-header">
    <button onclick={leave} aria-label="Back"><Icon name="back" /></button>
    <h1>{songId === 'new' ? 'New song' : 'Edit song'}</h1>
    <button class="fav" class:on={favorite} onclick={() => (favorite = !favorite)} aria-label="Favorite">
      <Icon name={favorite ? 'starFilled' : 'star'} size={24} />
    </button>
  </div>

  <div class="card">
    <div class="field">
      <label for="f-title">Title</label>
      <input id="f-title" value={meta.title ?? ''} oninput={(e) => setField('title', e.currentTarget.value)} placeholder="Song title" />
    </div>
    <div class="field sep">
      <label for="f-artist">Artist</label>
      <input id="f-artist" value={meta.artist ?? ''} oninput={(e) => setField('artist', e.currentTarget.value)} placeholder="Optional" />
    </div>
    <div class="grid sep">
      <div class="field">
        <label for="f-key">Key</label>
        <input id="f-key" value={meta.key ?? ''} oninput={(e) => setField('key', e.currentTarget.value)} placeholder="G" />
      </div>
      <div class="field">
        <label for="f-dur">Duration</label>
        <input id="f-dur" inputmode="numeric" bind:value={durationText} onblur={() => commitDuration('duration', durationText)} placeholder="4:12" />
        {#if durationError}<span class="error">Use m:ss</span>{/if}
      </div>
      <div class="field">
        <label for="f-scroll">Scroll time</label>
        <input id="f-scroll" inputmode="numeric" bind:value={scrollText} onblur={() => commitDuration('x_scroll_duration', scrollText)} placeholder={durationText || '3:30'} />
        {#if scrollError}<span class="error">Use m:ss</span>{/if}
      </div>
    </div>
  </div>
  <p class="subtle hint">Scroll time = from tapping play to the end of the lyrics. Empty uses the duration.</p>

  <div class="tools">
    <div class="segmented small">
      <button class:active={!preview} onclick={() => (preview = false)}>Text</button>
      <button class:active={preview} onclick={() => (preview = true)}>Preview</button>
    </div>
    <button class="btn-secondary" onclick={paste}>Paste</button>
    <button class="btn-secondary" onclick={() => fileInput.click()}>Import</button>
  </div>

  {#if preview}
    <div class="preview" style:background={previewSettings.backgroundColor}>
      <LyricsView song={parsed} settings={previewSettings} accent={app.settings.accentColor} />
    </div>
  {:else}
    <textarea
      class="body"
      bind:value={body}
      onblur={syncDurationFields}
      spellcheck="false"
      autocapitalize="sentences"
      placeholder={'Paste or type lyrics.\n\n[G]Chords go in [D]brackets\n{soc} … {eoc} marks a chorus\n{c: Solo} adds a note\n{start} marks where to tap play'}
    ></textarea>
  {/if}

  <details class="help">
    <summary>ChordPro quick help</summary>
    <ul>
      <li><code>[Am]word</code> — chord above the syllable</li>
      <li><code>{'{soc}'}</code> … <code>{'{eoc}'}</code> — chorus; <code>{'{sov: Verse 1}'}</code> … <code>{'{eov}'}</code> — verse; <code>{'{sob}'}</code> … <code>{'{eob}'}</code> — bridge</li>
      <li><code>{'{c: Solo — 8 bars}'}</code> — note</li>
      <li><code>{'{start}'}</code> — orange arrow: tap play here</li>
    </ul>
  </details>

  {#if existing}
    <div class="card more">
      <button class="row" onclick={() => exportSongFile({ ...existing, body })}><Icon name="share" size={22} /><span class="grow">Export as .cho file</span></button>
      {#if confirmDelete}
        <div class="row danger-row">
          <span class="grow">Delete this song?</span>
          <button class="btn-secondary" onclick={() => (confirmDelete = false)}>Cancel</button>
          <button class="btn-secondary btn-danger" onclick={remove}>Delete</button>
        </div>
      {:else}
        <button class="row btn-danger" onclick={() => (confirmDelete = true)}><Icon name="trash" size={22} /><span class="grow">Delete song</span></button>
      {/if}
    </div>
  {/if}
</div>

<input bind:this={fileInput} type="file" accept={SONG_FILE_ACCEPT} hidden onchange={importFile} />

<div class="bottom-actions">
  <button class="btn-primary" onclick={save}>Save song</button>
</div>

<ConfirmDiscard open={askDiscard} onKeep={() => (askDiscard = false)} onDiscard={() => navigate({ name: 'library' }, true)} onSave={() => { askDiscard = false; void save() }} />

<style>
  .screen-header .fav { color: var(--text-2); }
  .screen-header .fav.on { color: var(--accent); }
  .sep { border-top: 1px solid var(--line); }
  .grid { display: grid; grid-template-columns: 1fr 1fr 1fr; }
  .grid .field + .field { border-left: 1px solid var(--line); }
  .grid input { width: 100%; }
  .hint { margin: 8px 4px 16px; }
  .tools { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 10px; }
  .tools .segmented { flex: 1 1 100%; }
  .tools .btn-secondary { flex: 1; }
  .body {
    width: 100%;
    min-height: 50vh;
    padding: 14px 16px;
    border: 0;
    border-radius: var(--radius);
    background: var(--card);
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    font-size: 16px;
    line-height: 1.5;
    resize: vertical;
    outline: none;
  }
  .preview { border-radius: var(--radius); padding: 8px 0 24px; overflow: hidden; }
  .help { margin: 16px 4px; color: var(--text-2); font-size: 14px; }
  .help summary { cursor: pointer; min-height: 32px; }
  .help code { color: var(--text); }
  .more { margin-top: 16px; }
  .danger-row { gap: 8px; }
</style>
