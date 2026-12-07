<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { flip } from 'svelte/animate'
  import Icon from '../components/Icon.svelte'
  import Sheet from '../components/Sheet.svelte'
  import { newId } from '../lib/db/store'
  import type { Setlist } from '../lib/db/types'
  import { lastPlayed } from '../lib/library/lastPlayed'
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

  // Compact view: titles only, short rows. Remembered on this device for every setlist.
  let compact = $state(localStorage.getItem('tm.setlistCompact') === '1')
  $effect(() => localStorage.setItem('tm.setlistCompact', compact ? '1' : '0'))

  // Where the show is: the last song opened from this setlist, highlighted and scrolled into view.
  // svelte-ignore state_referenced_locally
  const current = setlistId === 'new' ? null : lastPlayed(setlistId)

  // Reorder safely: hold ☰ for a second until the row lifts, then drag. A quick touch or a move
  // before that does nothing, so a song can't be moved by accident.
  const HOLD_MS = 1000
  let holdIndex = $state<number | null>(null)
  let dragIndex = $state<number | null>(null)
  let rows: HTMLElement[] = $state([])
  let holdTimer: ReturnType<typeof setTimeout> | undefined
  let holdStart = { x: 0, y: 0 }
  let lastY = 0
  let edgeLoop = 0

  function pressGrip(e: PointerEvent, i: number) {
    confirmRemove = null
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    holdStart = { x: e.clientX, y: e.clientY }
    lastY = e.clientY
    holdIndex = i
    clearTimeout(holdTimer)
    holdTimer = setTimeout(() => {
      holdIndex = null
      dragIndex = i
      navigator.vibrate?.(15)
      edgeLoop = requestAnimationFrame(scrollAtEdges)
    }, HOLD_MS)
  }

  function moveGrip(e: PointerEvent) {
    lastY = e.clientY
    if (holdIndex !== null) {
      // Moved before the row lifted: not a reorder.
      if (Math.hypot(e.clientX - holdStart.x, e.clientY - holdStart.y) > 10) releaseGrip()
      return
    }
    if (dragIndex !== null) moveTo(e.clientY)
  }

  function moveTo(y: number) {
    if (dragIndex === null) return
    const over = rows.findIndex((r) => {
      if (!r) return false
      const b = r.getBoundingClientRect()
      return y >= b.top && y <= b.bottom
    })
    if (over >= 0 && over !== dragIndex) {
      const next = [...songIds]
      const [moved] = next.splice(dragIndex, 1)
      next.splice(over, 0, moved)
      songIds = next
      dragIndex = over
    }
  }

  // While dragging near the top or bottom of the screen, scroll the page so long lists can be reordered.
  function scrollAtEdges() {
    if (dragIndex === null) return
    const zone = 90
    const dy = lastY < zone ? -(zone - lastY) / 6 : lastY > innerHeight - zone ? (lastY - innerHeight + zone) / 6 : 0
    if (dy) {
      scrollBy(0, dy)
      moveTo(lastY)
    }
    edgeLoop = requestAnimationFrame(scrollAtEdges)
  }

  function releaseGrip() {
    clearTimeout(holdTimer)
    cancelAnimationFrame(edgeLoop)
    holdIndex = null
    if (dragIndex === null) return
    dragIndex = null
    void persist()
  }

  onMount(() => {
    const i = current ? songIds.indexOf(current) : -1
    if (i >= 0) void tick().then(() => rows[i]?.scrollIntoView({ block: 'center' }))
    return () => {
      clearTimeout(holdTimer)
      cancelAnimationFrame(edgeLoop)
    }
  })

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
      <span class="subtle count">{songIds.length} song{songIds.length === 1 ? '' : 's'}{total ? ` · ${Math.round(total / 60)} min` : ''}</span>
      <label class="compact-toggle">
        <input type="checkbox" bind:checked={compact} />
        <span>Compact</span>
      </label>
      <button class="btn-secondary" onclick={() => (picking = true)}><Icon name="plus" size={18} /> Add</button>
    </div>

    {#if songIds.length}
      <div class="card" class:compact class:reordering={dragIndex !== null} role="list">
        {#each songIds as id, i (id)}
          {@const song = byId.get(id)}
          <div
            class="row item"
            class:holding={holdIndex === i}
            class:dragging={dragIndex === i}
            class:first={i === 0}
            class:current={id === current}
            bind:this={rows[i]}
            animate:flip={{ duration: 160 }}
            role="listitem"
          >
            {#if confirmRemove === i}
              <span class="grow confirm">Remove “{song ? songTitle(song) : 'Missing song'}”?</span>
              <button class="btn-secondary small" onclick={() => (confirmRemove = null)}>Cancel</button>
              <button class="btn-secondary small btn-danger" onclick={() => removeAt(i)}>Remove</button>
            {:else}
              <span
                class="grip"
                onpointerdown={(e) => pressGrip(e, i)}
                onpointermove={moveGrip}
                onpointerup={releaseGrip}
                onpointercancel={releaseGrip}
                oncontextmenu={(e) => e.preventDefault()}
                role="button"
                tabindex="-1"
                aria-label="Hold, then drag to reorder"
                style:--hold-ms="{HOLD_MS}ms"
              ><Icon name="grip" size={22} /></span>
              <button class="grow open" onclick={() => song && play(id)} disabled={!song}>
                <span class="num">{String(i + 1).padStart(2, '0')}</span>
                <span class="text">
                  <span class="title">{song ? songTitle(song) : 'Missing song'}</span>
                  {#if song && !compact}<span class="meta">{[songMeta(song).key, songMeta(song).duration ? formatDuration(songMeta(song).duration!) : null].filter(Boolean).join(' · ')}</span>{/if}
                </span>
                <span class="go"><Icon name={i === 0 ? 'play' : 'chevron'} size={20} /></span>
              </button>
              <button class="x" onclick={() => (confirmRemove = i)} aria-label="Remove from setlist"><Icon name="close" size={20} /></button>
            {/if}
          </div>
        {/each}
      </div>
      <p class="subtle hint">Tap a song to play. To reorder, hold ☰ until the song lifts, then drag.</p>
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
  .head { display: flex; align-items: center; gap: 12px; margin: 4px 0 12px; }
  .head .count { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .head .btn-secondary { display: inline-flex; align-items: center; gap: 4px; flex: none; }
  .compact-toggle { display: flex; align-items: center; gap: 6px; color: var(--text-2); font-size: 14px; min-height: 40px; flex: none; }
  .compact-toggle input { width: 18px; height: 18px; accent-color: var(--accent); margin: 0; }
  .item { gap: 2px; padding: 4px 6px; min-height: 60px; position: relative; transition: transform 0.15s, box-shadow 0.15s, background 0.15s; }
  .item .title { font-size: 19px; }
  /* Last song played from this setlist. */
  .item.current { background: color-mix(in srgb, var(--accent) 14%, transparent); box-shadow: inset 4px 0 0 var(--accent); }
  .item.current .title, .item.current .num { color: var(--accent); }
  .card > .item.current:first-child { border-radius: var(--radius) var(--radius) 0 0; }
  .card > .item.current:last-child { border-radius: 0 0 var(--radius) var(--radius); }
  .card > .item.current:only-child { border-radius: var(--radius); }
  /* Reordering: the held song lifts off the list. */
  .reordering .item:not(.dragging) { opacity: 0.55; }
  .item.dragging {
    z-index: 2;
    background: var(--card-2);
    border-radius: 12px;
    transform: scale(1.03);
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.6), 0 0 0 2px var(--accent);
  }
  .grip {
    color: var(--text-2);
    display: grid;
    place-items: center;
    width: 36px;
    height: 44px;
    border-radius: 10px;
    touch-action: none;
    cursor: grab;
    flex: none;
    position: relative;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  /* Holding ☰: the handle fills up with the accent color during the hold time. */
  .grip > :global(*) { position: relative; }
  .holding .grip { color: var(--text); background: color-mix(in srgb, var(--accent) 12%, transparent); }
  .holding .grip::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: color-mix(in srgb, var(--accent) 45%, transparent);
    transform-origin: bottom;
    animation: hold var(--hold-ms) linear forwards;
  }
  @keyframes hold { from { transform: scaleY(0); } to { transform: scaleY(1); } }
  .dragging .grip { color: var(--accent); cursor: grabbing; }
  /* Compact: title only, rows as short as is still safe to tap. */
  .compact .item { min-height: 44px; padding: 0 6px; }
  .compact .item :global(button), .compact .grip { min-height: 40px; height: 40px; }
  .compact .open { padding: 0; }
  .open { display: flex; align-items: center; gap: 8px; text-align: left; min-width: 0; padding: 6px 0; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .num { color: var(--text-2); font-size: 14px; width: 22px; font-variant-numeric: tabular-nums; flex: none; }
  .go { color: var(--text-2); display: grid; place-items: center; }
  .first .num, .first .go { color: var(--accent); }
  .item.current .go { color: var(--accent); }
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
