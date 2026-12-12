<script lang="ts">
  import ConfirmDiscard from '../components/ConfirmDiscard.svelte'
  import { guardTapScroll } from '../lib/device/tapScrollGuard'
  import FieldControl from '../components/FieldControl.svelte'
  import { withAutoTitle } from '../lib/chordpro/title'
  import type { DisplaySettings } from '../lib/settings/types'
  import Icon from '../components/Icon.svelte'
  import LyricsView from '../components/LyricsView.svelte'
  import { setMeta, type MetaKey } from '../lib/chordpro/meta'
  import { parseSong } from '../lib/chordpro/parse'
  import type { Song } from '../lib/db/types'
  import { navigate } from '../lib/router.svelte'
  import { exportSongFile, readSongFiles, SONG_FILE_ACCEPT } from '../lib/sync/files'
  import { activeSkin, app, mutate, session, toast } from '../lib/state.svelte'
  import { resolveSettings } from '../lib/settings/resolve'
  import { formatDuration, parseDuration } from '../lib/time/duration'

  let { songId }: { songId: string | 'new' } = $props()

  const existing = $derived(songId === 'new' ? undefined : app.songs.find((s) => s.id === songId))
  // Editor works on a draft copy; the route is keyed by songId, so initial values are enough.
  // svelte-ignore state_referenced_locally
  let body = $state(existing?.body ?? '')
  // svelte-ignore state_referenced_locally
  let favorite = $state(existing?.favorite ?? false)
  // Display settings of this song only (new songs start from the Default profile).
  // svelte-ignore state_referenced_locally
  let songSettings = $state<DisplaySettings>({ ...(existing?.settings ?? app.profile) })
  // Opened from the show screen → return there (the song starts again from the top).
  // svelte-ignore state_referenced_locally
  const fromLive = session.resume?.songId === songId
  function done() {
    if (fromLive && history.length > 1) history.back()
    else navigate({ name: 'library' }, true)
  }
  let preview = $state(false)
  let askDiscard = $state(false)
  let confirmDelete = $state(false)
  let fileInput: HTMLInputElement
  let textArea = $state<HTMLTextAreaElement>()

  // The lyrics box grows with its text, so only the page scrolls. A box that scrolls
  // inside a scrolling page makes iOS text selection and copy/paste unreliable.
  $effect(() => {
    void body
    const ta = textArea
    if (!ta) return
    const y = scrollY
    ta.style.height = 'auto'
    ta.style.height = `${ta.scrollHeight + 2}px`
    scrollTo(0, y)
  })
  // Tapping a spot in the lyrics should not make the page jump.
  let headerEl = $state<HTMLElement>()
  $effect(() => {
    const ta = textArea
    if (!ta) return
    return guardTapScroll(ta, { topInset: () => headerEl?.getBoundingClientRect().bottom ?? 0 })
  })

  const parsed = $derived(parseSong(body))
  const meta = $derived(parsed.meta)

  // Duration fields keep raw text so half-typed values are not rejected mid-typing.
  // svelte-ignore state_referenced_locally
  let durationText = $state(meta.duration ? formatDuration(meta.duration) : '')
  // svelte-ignore state_referenced_locally
  let scrollText = $state(meta.scrollDuration ? formatDuration(meta.scrollDuration) : '')
  // svelte-ignore state_referenced_locally
  const initial = { body, favorite, durationText, scrollText, settings: JSON.stringify(songSettings) }
  const dirty = $derived(
    body !== initial.body ||
      favorite !== initial.favorite ||
      durationText !== initial.durationText ||
      scrollText !== initial.scrollText ||
      JSON.stringify(songSettings) !== initial.settings,
  )
  function leave() {
    if (dirty) askDiscard = true
    else done()
  }

  const displayFields: (keyof DisplaySettings)[] = [
    'fontFamily', 'fontSize', 'lineHeight', 'textColor', 'backgroundColor', 'chordColor', 'showChords', 'showMarker', 'showLine', 'markerColor', 'brightness', 'speedAdjust',
  ]
  function setSetting<K extends keyof DisplaySettings>(field: K, value: DisplaySettings[K]) {
    songSettings = { ...songSettings, [field]: value }
  }

  const durationError = $derived(durationText.trim() !== '' && parseDuration(durationText) === null)
  const scrollError = $derived(scrollText.trim() !== '' && parseDuration(scrollText) === null)

  function setField(key: MetaKey, value: string) {
    body = setMeta(body, key, value.trim() === '' ? null : value.trim())
  }

  function commitDuration(key: 'duration' | 'x_scroll_duration', text: string) {
    const t = text.trim()
    const sec = parseDuration(t)
    if (t === '') setField(key, '')
    else if (sec !== null) {
      setField(key, formatDuration(sec))
      if (key === 'duration') durationText = formatDuration(sec)
      else scrollText = formatDuration(sec)
    }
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
    if (durationError || scrollError) return toast('Check the time fields — type 412 for 4:12')
    // iOS does not blur a field when a button is tapped: commit typed times here too.
    commitDuration('duration', durationText)
    commitDuration('x_scroll_duration', scrollText)
    body = withAutoTitle(body)
    const settings = { ...songSettings }
    let saved: Song
    if (existing) {
      saved = await mutate((s) => s.saveSong({ ...existing, body, favorite, settings }))
    } else {
      saved = await mutate(async (s) => {
        const created = await s.createSong(body)
        return s.saveSong({ ...created, favorite, settings })
      })
    }
    toast('Saved')
    done()
    return saved
  }

  async function remove() {
    if (existing) await mutate((s) => s.deleteSong(existing.id))
    navigate({ name: 'library' }, true)
  }

  const CHORDPRO_CODES: [string, string][] = [
    ['[Am]word', 'chord above the syllable'],
    ['{soc}', 'chorus start'],
    ['{eoc}', 'chorus end'],
    ['{sov: Verse 1}', 'verse start'],
    ['{eov}', 'verse end'],
    ['{sob}', 'bridge start'],
    ['{eob}', 'bridge end'],
    ['{c: Solo - 8 bars}', 'comment'],
    ['{pause}', 'PAUSE: scrolling stops at the upper third; tap to go on'],
    ['{start}', 'orange arrow: tap time'],
    ['{title: Song name}', 'title'],
    ['{artist: Name}', 'artist'],
    ['{key: G}', 'key'],
    ['{duration: 4:12}', 'song length'],
  ]

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      // Fallback for browsers that block the async clipboard.
      const ta = document.createElement('textarea')
      ta.value = code
      ta.setAttribute('readonly', '')
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0'
      document.body.appendChild(ta)
      ta.select()
      ta.setSelectionRange(0, code.length)
      const ok = document.execCommand('copy')
      ta.remove()
      if (!ok) return toast('Copy is blocked here')
    }
    toast(`Copied ${code}`)
  }

  const previewSettings = $derived(
    resolveSettings(songSettings, activeSkin()),
  )
</script>

<div class="screen">
  <div class="sticky-head" bind:this={headerEl}>
  <div class="screen-header">
    <button onclick={leave} aria-label="Back"><Icon name="back" /></button>
    <h1>{songId === 'new' ? 'New song' : 'Edit song'}</h1>
    <button class="fav" class:on={favorite} onclick={() => (favorite = !favorite)} aria-label="Favorite">
      <Icon name={favorite ? 'starFilled' : 'star'} size={24} />
    </button>
    <!-- Save also lives up here: the iOS keyboard bar covers the bottom one while typing. -->
    <button class="action" onclick={save}>Save</button>
  </div>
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
        {#if durationError}<span class="error">e.g. 412 = 4:12</span>{/if}
      </div>
      <div class="field">
        <label for="f-scroll">Scroll time</label>
        <input id="f-scroll" inputmode="numeric" bind:value={scrollText} onblur={() => commitDuration('x_scroll_duration', scrollText)} placeholder={durationText || '3:30'} />
        {#if scrollError}<span class="error">e.g. 330 = 3:30</span>{/if}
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
      bind:this={textArea}
      bind:value={body}
      onblur={syncDurationFields}
      spellcheck="false"
      autocapitalize="sentences"
      placeholder={'Paste or type lyrics.\n\n[G]Chords go in [D]brackets\n{soc} … {eoc} marks a chorus\n{c: Solo} adds a note\n{pause} stops the scrolling\n{start} marks where to tap play'}
    ></textarea>
  {/if}

  <details class="help">
    <summary>ChordPro quick help</summary>
    <ul class="codes">
      {#each CHORDPRO_CODES as [code, what] (code)}
        <li>
          <code>{code}</code><span class="what"> - {what}</span>
          <button class="copy" onclick={() => copyCode(code)} aria-label="Copy {code}"><Icon name="copy" size={18} /></button>
        </li>
      {/each}
    </ul>
  </details>

  <div class="section-title">Display — this song only</div>
  <div class="card display">
    {#each displayFields as f (f)}
      <div class="cell"><FieldControl field={f} value={songSettings[f]} onChange={(v) => setSetting(f, v as never)} /></div>
    {/each}
  </div>
  {#if activeSkin()}
    <p class="subtle hint">Skin “{activeSkin()!.name}” is on and may override some of these while it is active.</p>
  {/if}
  <button class="link reset" onclick={() => (songSettings = { ...app.profile })}>Reset display to Default profile</button>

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

  <!-- In the page, not pinned to the screen bottom: a bar fixed over the iOS keyboard
       gets in the way of taps and text selection. Save is also in the header. -->
  <button class="btn-primary save-end" onclick={save}>Save song</button>
</div>

<input bind:this={fileInput} type="file" accept={SONG_FILE_ACCEPT} hidden onchange={importFile} />


<ConfirmDiscard open={askDiscard} onKeep={() => (askDiscard = false)} onDiscard={done} onSave={() => { askDiscard = false; void save() }} />

<style>
  .sticky-head { padding-bottom: 8px; margin-bottom: 8px; }
  .sticky-head .screen-header { margin-bottom: 0; }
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
    resize: none;
    overflow: hidden;
    outline: none;
  }
  .preview { border-radius: var(--radius); padding: 8px 0 24px; overflow: hidden; }
  .help { margin: 16px 4px; color: var(--text-2); font-size: 14px; }
  .help summary { cursor: pointer; min-height: 32px; }
  .help code { color: var(--text); }
  .codes { list-style: none; padding: 0; margin: 8px 0 0; }
  .codes li { display: flex; align-items: center; gap: 4px; min-height: 40px; border-top: 1px solid var(--line); }
  .codes .what { flex: 1; min-width: 0; }
  .copy { color: var(--accent); display: grid; place-items: center; min-width: 40px; min-height: 40px; }
  .more { margin-top: 16px; }
  .display > .cell + .cell { border-top: 1px solid var(--line); }
  .link { color: var(--accent); font-size: 16px; min-height: 40px; margin: 8px 4px 0; }
  .danger-row { gap: 8px; }
  .save-end { width: 100%; margin-top: 20px; }
</style>
