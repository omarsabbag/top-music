<script lang="ts">
  import { onMount } from 'svelte'
  import Icon from '../components/Icon.svelte'
  import Sheet from '../components/Sheet.svelte'
  import { newId } from '../lib/db/store'
  import type { Setlist } from '../lib/db/types'
  import { orderedSongIds, setlistTotal, songMeta, songTitle } from '../lib/library/order'
  import { navigate } from '../lib/router.svelte'
  import { app, mutate, toast } from '../lib/state.svelte'
  import { formatDuration } from '../lib/time/duration'

  // One page for a setlist: play, rename, add, reorder and remove. Every change is saved at once.
  let { setlistId }: { setlistId: string | 'new' } = $props()

  const existing = $derived(setlistId === 'new' ? undefined : app.setlists.find((l) => l.id === setlistId && l.deletedAt === null))
  // svelte-ignore state_referenced_locally
  let name = $state(existing?.name ?? '')
  // svelte-ignore state_referenced_locally
  let songIds = $state<string[]>(existing ? orderedSongIds({ setlistId: existing.id }, app.songs, app.setlists) : [])
  let picking = $state(false)
  let query = $state('')
  let confirmDelete = $state(false)
  let confirmRemove = $state<number | null>(null)

  // "New setlist": create an empty one right away, then show it like any other.
  onMount(() => {
    if (setlistId !== 'new') return
    const id = newId()
    void mutate((s) => s.saveSetlist({ id, name: '', songIds: [], createdAt: Date.now(), updatedAt: 0, deletedAt: null })).then(() =>
      navigate({ name: 'setlist', setlistId: id }, true),
    )
  })

  const byId = $derived(new Map(app.songs.map((s) => [s.id, s])))
  const allSongs = $derived(orderedSongIds('all', app.songs, app.setlists).map((id) => byId.get(id)!))
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const candidates = $derived(allSongs.filter((s) => norm(songTitle(s)).includes(norm(query.trim()))))
  const total = $derived(setlistTotal(songIds, app.songs))

  async function persist() {
    if (!existing) return
    const list: Setlist = { ...existing, name: name.trim(), songIds: [...songIds], updatedAt: 0 }
    await mutate((s) => s.saveSetlist(list))
  }

  let nameTimer: ReturnType<typeof setTimeout> | undefined
  function onName() {
    clearTimeout(nameTimer)
    nameTimer = setTimeout(() => void persist(), 500)
  }

  function toggleSong(id: string) {
    songIds = songIds.includes(id) ? songIds.filter((x) => x !== id) : [...songIds, id]
    void persist()
  }

  function removeAt(i: number) {
    songIds = songIds.filter((_, j) => j !== i)
    confirmRemove = null
    void persist()
  }

  // Drag to reorder by the ☰ handle (pointer, works with touch).
  let dragIndex = $state<number | null>(null)
  let rows: HTMLElement[] = $state([])
  function startDrag(e: PointerEvent, i: number) {
    dragIndex = i
    confirmRemove = null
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
    if (dragIndex === null) return
    dragIndex = null
    void persist()
  }

  async function leave() {
    clearTimeout(nameTimer)
    if (existing && !name.trim() && songIds.length === 0) {
      // Nothing was put in it: don't leave an empty "Untitled" setlist behind.
      await mutate((s) => s.deleteSetlist(existing.id))
    } else {
      await persist()
    }
    navigate({ name: 'library' }, true)
  }

  async function remove() {
    if (existing) await mutate((s) => s.deleteSetlist(existing.id))
    toast('Setlist deleted')
    navigate({ name: 'library' }, true)
  }

  function play(id: string) {
    if (!existing) return
    clearTimeout(nameTimer)
    void persist()
    navigate({ name: 'live', songId: id, from: { setlistId: existing.id } })
  }
</script>

<div class="screen">
  <div class="screen-header">
    <button onclick={leave} aria-label="Back"><Icon name="back" /></button>
    <input class="name" bind:value={name} oninput={onName} onblur={() => void persist()} placeholder="Setlist name" aria-label="Setlist name" />
  </div>

  {#if setlistId !== 'new' && !existing}
    <p class="subtle">This setlist no longer exists.</p>
  {:else}
    <div class="head">
      <span class="subtle">{songIds.length} song{songIds.length === 1 ? '' : 's'}{total ? ` · ${Math.round(total / 60)} min` : ''}</span>
      <button class="btn-secondary" onclick={() => (picking = true)}><Icon name="plus" size={18} /> Add songs</button>
    </div>

    {#if songIds.length}
      <div class="card" role="list">
        {#each songIds as id, i (id)}
          {@const song = byId.get(id)}
          <div class="row item" class:dragging={dragIndex === i} class:first={i === 0} bind:this={rows[i]} role="listitem">
            {#if confirmRemove === i}
              <span class="grow confirm">Remove “{song ? songTitle(song) : 'Missing song'}”?</span>
              <button class="btn-secondary small" onclick={() => (confirmRemove = null)}>Cancel</button>
              <button class="btn-secondary small btn-danger" onclick={() => removeAt(i)}>Remove</button>
            {:else}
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
              <button class="grow open" onclick={() => song && play(id)} disabled={!song}>
                <span class="num">{String(i + 1).padStart(2, '0')}</span>
                <span class="text">
                  <span class="title">{song ? songTitle(song) : 'Missing song'}</span>
                  {#if song}<span class="meta">{[songMeta(song).key, songMeta(song).duration ? formatDuration(songMeta(song).duration!) : null].filter(Boolean).join(' · ')}</span>{/if}
                </span>
                <span class="go"><Icon name={i === 0 ? 'play' : 'chevron'} size={20} /></span>
              </button>
              <button class="x" onclick={() => (confirmRemove = i)} aria-label="Remove from setlist"><Icon name="close" size={20} /></button>
            {/if}
          </div>
        {/each}
      </div>
      <p class="subtle hint">Tap a song to play. Drag ☰ to reorder.</p>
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
  {/if}
</div>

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
  .name {
    flex: 1;
    min-width: 0;
    background: none;
    border: 0;
    outline: none;
    font-size: 28px;
    font-weight: 700;
    padding: 4px 0;
    border-bottom: 1px dashed transparent;
  }
  .name:focus { border-bottom-color: var(--line); }
  .head { display: flex; align-items: center; justify-content: space-between; margin: 4px 0 12px; }
  .head .btn-secondary { display: inline-flex; align-items: center; gap: 4px; }
  .item { gap: 2px; padding: 4px 6px; min-height: 60px; }
  .item.dragging { background: var(--card-2); }
  .grip { color: var(--text-2); display: grid; place-items: center; width: 36px; height: 44px; touch-action: none; cursor: grab; flex: none; }
  .open { display: flex; align-items: center; gap: 8px; text-align: left; min-width: 0; padding: 6px 0; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .num { color: var(--text-2); font-size: 14px; width: 22px; font-variant-numeric: tabular-nums; flex: none; }
  .go { color: var(--text-2); display: grid; place-items: center; }
  .first .num, .first .go { color: var(--accent); }
  .x { color: var(--text-2); display: grid; place-items: center; min-width: 40px; }
  .confirm { font-size: 15px; padding-left: 8px; }
  .small { min-height: 36px; padding: 0 12px; font-size: 14px; }
  .hint { margin: 8px 4px 0; font-size: 13px; }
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
