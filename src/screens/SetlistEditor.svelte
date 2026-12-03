<script lang="ts">
  import ConfirmDiscard from '../components/ConfirmDiscard.svelte'
  import Icon from '../components/Icon.svelte'
  import Sheet from '../components/Sheet.svelte'
  import { newId } from '../lib/db/store'
  import type { Setlist } from '../lib/db/types'
  import { orderedSongIds, setlistTotal, songMeta, songTitle } from '../lib/library/order'
  import { navigate } from '../lib/router.svelte'
  import { app, mutate, toast } from '../lib/state.svelte'
  import { formatDuration } from '../lib/time/duration'

  let { setlistId }: { setlistId: string | 'new' } = $props()

  const existing = $derived(setlistId === 'new' ? undefined : app.setlists.find((l) => l.id === setlistId))
  // svelte-ignore state_referenced_locally
  let name = $state(existing?.name ?? '')
  // svelte-ignore state_referenced_locally
  let songIds = $state<string[]>(
    existing ? orderedSongIds({ setlistId: existing.id }, app.songs, app.setlists) : [],
  )
  let picking = $state(false)
  let query = $state('')
  let confirmDelete = $state(false)
  let askDiscard = $state(false)
  // svelte-ignore state_referenced_locally
  const initial = { name, ids: songIds.join() }
  const dirty = $derived(name !== initial.name || songIds.join() !== initial.ids)
  function leave() {
    if (dirty) askDiscard = true
    else back()
  }
  // Back to the setlist screen when editing an existing one.
  function back() {
    navigate(existing ? { name: 'setlist', setlistId: existing.id } : { name: 'library' }, true)
  }

  const byId = $derived(new Map(app.songs.map((s) => [s.id, s])))
  const allSongs = $derived(orderedSongIds('all', app.songs, app.setlists).map((id) => byId.get(id)!))
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const candidates = $derived(allSongs.filter((s) => norm(songTitle(s)).includes(norm(query.trim()))))
  const total = $derived(setlistTotal(songIds, app.songs))

  function move(i: number, delta: number) {
    const j = i + delta
    if (j < 0 || j >= songIds.length) return
    const next = [...songIds]
    ;[next[i], next[j]] = [next[j], next[i]]
    songIds = next
  }

  function toggleSong(id: string) {
    songIds = songIds.includes(id) ? songIds.filter((x) => x !== id) : [...songIds, id]
  }

  // Drag to reorder (pointer, works with touch).
  let dragIndex = $state<number | null>(null)
  let rows: HTMLElement[] = $state([])
  function startDrag(e: PointerEvent, i: number) {
    dragIndex = i
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function onDrag(e: PointerEvent) {
    if (dragIndex === null) return
    const over = rows.findIndex((r) => {
      if (!r) return false
      const b = r.getBoundingClientRect()
      return e.clientY >= b.top && e.clientY <= b.bottom
    })
    if (over >= 0 && over !== dragIndex) {
      const next = [...songIds]
      const [moved] = next.splice(dragIndex, 1)
      next.splice(over, 0, moved)
      songIds = next
      dragIndex = over
    }
  }
  function endDrag() {
    dragIndex = null
  }

  async function save() {
    const list: Setlist = {
      id: existing?.id ?? newId(),
      name: name.trim() || 'Untitled setlist',
      songIds,
      createdAt: existing?.createdAt ?? Date.now(),
      updatedAt: 0,
      deletedAt: null,
    }
    await mutate((s) => s.saveSetlist(list))
    toast('Setlist saved')
    navigate({ name: 'setlist', setlistId: list.id }, true)
  }

  async function remove() {
    if (existing) await mutate((s) => s.deleteSetlist(existing.id))
    navigate({ name: 'library' }, true)
  }
</script>

<div class="screen">
  <div class="screen-header">
    <button onclick={leave} aria-label="Back"><Icon name="back" /></button>
    <h1>{setlistId === 'new' ? 'New setlist' : 'Edit setlist'}</h1>
  </div>

  <div class="card">
    <div class="field">
      <label for="sl-name">Name</label>
      <input id="sl-name" bind:value={name} placeholder="Tonight's set" />
    </div>
  </div>

  <div class="head">
    <div class="section-title">Songs · {songIds.length}{total ? ` · ${Math.round(total / 60)} min` : ''}</div>
    <button class="btn-secondary" onclick={() => (picking = true)}><Icon name="plus" size={18} /> Add songs</button>
  </div>

  {#if songIds.length}
    <div class="card" role="list">
      {#each songIds as id, i (id)}
        {@const song = byId.get(id)}
        <div class="row item" class:dragging={dragIndex === i} bind:this={rows[i]} role="listitem">
          <span
            class="grip"
            onpointerdown={(e) => startDrag(e, i)}
            onpointermove={onDrag}
            onpointerup={endDrag}
            onpointercancel={endDrag}
            role="button"
            tabindex="-1"
            aria-label="Drag to reorder"
          ><Icon name="grip" size={22} /></span>
          <span class="num">{String(i + 1).padStart(2, '0')}</span>
          <div class="grow">
            <div class="title">{song ? songTitle(song) : 'Missing song'}</div>
            {#if song}<div class="meta">{[songMeta(song).key, songMeta(song).duration ? formatDuration(songMeta(song).duration!) : null].filter(Boolean).join(' · ')}</div>{/if}
          </div>
          <button onclick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><Icon name="up" size={20} /></button>
          <button onclick={() => move(i, 1)} disabled={i === songIds.length - 1} aria-label="Move down"><Icon name="down" size={20} /></button>
          <button onclick={() => toggleSong(id)} aria-label="Remove from setlist"><Icon name="close" size={20} /></button>
        </div>
      {/each}
    </div>
  {:else}
    <p class="subtle">No songs yet. Tap “Add songs”.</p>
  {/if}

  {#if existing}
    <div class="danger">
      {#if confirmDelete}
        <div class="row card">
          <span class="grow">Delete this setlist? Songs stay in your library.</span>
          <button class="btn-secondary" onclick={() => (confirmDelete = false)}>Cancel</button>
          <button class="btn-secondary btn-danger" onclick={remove}>Delete</button>
        </div>
      {:else}
        <button class="row card btn-danger" onclick={() => (confirmDelete = true)}><Icon name="trash" size={22} /><span class="grow">Delete setlist</span></button>
      {/if}
    </div>
  {/if}
</div>

<div class="bottom-actions">
  <button class="btn-primary" onclick={save}>Save setlist</button>
</div>

<ConfirmDiscard open={askDiscard} onKeep={() => (askDiscard = false)} onDiscard={back} onSave={() => { askDiscard = false; void save() }} />

<Sheet open={picking} onClose={() => (picking = false)}>
  <div class="picker">
    <input class="search" type="search" placeholder="Search songs" bind:value={query} />
    <div class="card options">
      {#each candidates as song (song.id)}
        {@const on = songIds.includes(song.id)}
        <button class="row" onclick={() => toggleSong(song.id)}>
          <span class="box" class:on><Icon name="check" size={16} /></span>
          <span class="grow title">{songTitle(song)}</span>
        </button>
      {:else}
        <p class="subtle pad">No songs found.</p>
      {/each}
    </div>
    <button class="btn-primary" onclick={() => (picking = false)}>Done</button>
  </div>
</Sheet>

<style>
  .head { display: flex; align-items: flex-end; justify-content: space-between; margin: 8px 0; }
  .head .btn-secondary { display: inline-flex; align-items: center; gap: 4px; }
  .item { gap: 6px; padding: 6px 8px; }
  .item.dragging { background: var(--card-2); }
  .item button { color: var(--text-2); display: grid; place-items: center; min-width: 36px; }
  .item button:disabled { opacity: 0.25; }
  .grip { color: var(--text-2); display: grid; place-items: center; width: 36px; height: 44px; touch-action: none; cursor: grab; }
  .num { color: var(--text-2); font-size: 14px; width: 22px; font-variant-numeric: tabular-nums; }
  .danger { margin-top: 24px; }
  .picker { display: flex; flex-direction: column; gap: 10px; max-height: 75vh; }
  .search { height: 46px; border-radius: 12px; border: 0; padding: 0 14px; background: var(--card-2); font-size: 17px; outline: none; }
  .options { overflow: auto; background: var(--card-2); }
  .box {
    width: 24px;
    height: 24px;
    border-radius: 7px;
    border: 1.5px solid #5a5b60;
    display: grid;
    place-items: center;
    color: transparent;
  }
  .box.on { background: var(--accent); border-color: var(--accent); color: #000; }
  .pad { padding: 16px; }
</style>
