<script lang="ts">
  import { onMount, tick } from 'svelte'
  import Icon from '../components/Icon.svelte'
  import Sheet from '../components/Sheet.svelte'
  import { newId } from '../lib/db/store'
  import type { Setlist } from '../lib/db/types'
  import { lastPlayed } from '../lib/library/lastPlayed'
  import { orderedSongIds, setlistTotal, songMeta, songTitle } from '../lib/library/order'
  import { navigate } from '../lib/router.svelte'
  import { app, mutate, toast } from '../lib/state.svelte'
  import { formatDuration, formatHoursMinutes } from '../lib/time/duration'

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

  // "Add songs" works on a draft: ticks change nothing until Done. Closing the sheet another way
  // (tapping outside it) drops the draft, so an accidental untick never removes a song.
  let draft = $state<string[]>([])
  function openPicker() {
    draft = [...songIds]
    query = ''
    picking = true
  }
  function toggleDraft(id: string) {
    draft = draft.includes(id) ? draft.filter((x) => x !== id) : [...draft, id]
  }
  function applyPicker() {
    // Keep the current order for songs that stay; new ones go to the end in the order they were ticked.
    songIds = [...songIds.filter((id) => draft.includes(id)), ...draft.filter((id) => !songIds.includes(id))]
    picking = false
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

  // Reorder safely: hold ☰ until the row lifts, then drag. A quick touch or a move before that
  // does nothing, so a song can't be moved by accident.
  // While dragging, the list order is not touched: the lifted row follows the finger and the rows
  // it passes slide out of its way. The new order is saved once, on release. The drag is followed on
  // the whole window, so the finger can wander off the handle (even sideways) without dropping the song.
  const HOLD_MS = 500
  let holdIndex = $state<number | null>(null)
  let drag = $state<{ from: number; to: number; dy: number; h: number } | null>(null)
  let dropping = $state(false)
  let rows: HTMLElement[] = $state([])
  let header: HTMLElement | undefined = $state()
  let holdTimer: ReturnType<typeof setTimeout> | undefined
  let holdStart = { x: 0, y: 0 }
  let lastY = 0
  let startDocY = 0
  let centers: number[] = []
  let edgeLoop = 0

  function pressGrip(e: PointerEvent, i: number) {
    if (drag || holdIndex !== null) return
    e.preventDefault()
    confirmRemove = null
    holdStart = { x: e.clientX, y: e.clientY }
    lastY = e.clientY
    holdIndex = i
    addEventListener('pointermove', onPointerMove)
    addEventListener('pointerup', release)
    addEventListener('pointercancel', release)
    document.addEventListener('touchmove', blockScroll, { passive: false })
    holdTimer = setTimeout(() => lift(i), HOLD_MS)
  }

  function lift(i: number) {
    holdIndex = null
    // Where every row sits now, in page coordinates, before anything moves.
    centers = rows.map((r) => {
      const b = r.getBoundingClientRect()
      return b.top + scrollY + b.height / 2
    })
    startDocY = lastY + scrollY
    drag = { from: i, to: i, dy: 0, h: rows[i].getBoundingClientRect().height }
    navigator.vibrate?.(15)
    edgeLoop = requestAnimationFrame(scrollAtEdges)
  }

  const blockScroll = (e: TouchEvent) => e.preventDefault()

  function onPointerMove(e: PointerEvent) {
    lastY = e.clientY
    if (holdIndex !== null) {
      // Moved before the row lifted: not a reorder.
      if (Math.hypot(e.clientX - holdStart.x, e.clientY - holdStart.y) > 10) release()
      return
    }
    follow()
  }

  /** Moves the lifted row with the finger and works out the slot it is over. */
  function follow() {
    if (!drag) return
    const dy = lastY + scrollY - startDocY
    const mid = centers[drag.from] + dy
    let to = drag.from
    while (to + 1 < centers.length && mid > centers[to + 1]) to++
    while (to - 1 >= 0 && mid < centers[to - 1]) to--
    drag = { ...drag, dy, to }
  }

  /** How far a row that is not being dragged slides to make room. */
  function shift(i: number): number {
    if (!drag || i === drag.from) return 0
    if (drag.from < i && i <= drag.to) return -drag.h
    if (drag.to <= i && i < drag.from) return drag.h
    return 0
  }

  // While dragging near the top (under the header) or bottom of the screen, scroll the page.
  function scrollAtEdges() {
    if (!drag) return
    const zone = 80
    const top = (header?.getBoundingClientRect().bottom ?? 0) + zone
    const bottom = innerHeight - zone
    const dy = lastY < top ? -(top - lastY) / 5 : lastY > bottom ? (lastY - bottom) / 5 : 0
    if (dy) {
      scrollBy(0, dy)
      follow()
    }
    edgeLoop = requestAnimationFrame(scrollAtEdges)
  }

  function release() {
    clearTimeout(holdTimer)
    cancelAnimationFrame(edgeLoop)
    removeEventListener('pointermove', onPointerMove)
    removeEventListener('pointerup', release)
    removeEventListener('pointercancel', release)
    document.removeEventListener('touchmove', blockScroll)
    holdIndex = null
    if (!drag) return
    const { from, to } = drag
    // Put the rows in their new order with no slide animation, so nothing jumps.
    dropping = true
    drag = null
    if (from !== to) {
      const next = [...songIds]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      songIds = next
      void persist()
    }
    requestAnimationFrame(() => requestAnimationFrame(() => (dropping = false)))
  }

  onMount(() => {
    const i = current ? songIds.indexOf(current) : -1
    if (i >= 0) void tick().then(() => rows[i]?.scrollIntoView({ block: 'center' }))
    return () => {
      clearTimeout(holdTimer)
      cancelAnimationFrame(edgeLoop)
      removeEventListener('pointermove', onPointerMove)
      removeEventListener('pointerup', release)
      removeEventListener('pointercancel', release)
      document.removeEventListener('touchmove', blockScroll)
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

<div>
  <!-- Stays put under the Library header while the list scrolls. -->
  <div class="sub-head" bind:this={header}>
  <div class="screen-header">
    <button onclick={leave} aria-label="Back"><Icon name="back" /></button>
    <input class="name" bind:value={name} oninput={onName} onblur={() => void persist()} placeholder="Setlist name" aria-label="Setlist name" />
  </div>

  {#if setlistId !== 'new' && !existing}
    <p class="subtle">This setlist no longer exists.</p>
  {:else}
    <div class="head">
      <span class="subtle count">{songIds.length} song{songIds.length === 1 ? '' : 's'}{total ? ` · ${formatHoursMinutes(total)}` : ''}</span>
      <label class="compact-toggle">
        <input type="checkbox" bind:checked={compact} />
        <span>Compact</span>
      </label>
      <button class="btn-secondary" onclick={openPicker}><Icon name="plus" size={18} /> Add</button>
    </div>
  {/if}
  </div>

  {#if setlistId === 'new' || existing}
    {#if songIds.length}
      <div class="card" class:compact class:reordering={drag !== null} class:dropping role="list">
        {#each songIds as id, i (id)}
          {@const song = byId.get(id)}
          <div
            class="row item"
            class:holding={holdIndex === i}
            class:dragging={drag?.from === i}
            class:first={i === 0}
            class:current={id === current}
            bind:this={rows[i]}
            style:transform={drag?.from === i ? `translateY(${drag.dy}px) scale(1.03)` : drag ? `translateY(${shift(i)}px)` : null}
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
        {@const on = draft.includes(song.id)}
        <button class="row" onclick={() => toggleDraft(song.id)}>
          <span class="box" class:on><Icon name="check" size={16} /></span>
          <span class="grow title">{songTitle(song)}</span>
        </button>
      {:else}
        <p class="subtle pad">No songs found.</p>
      {/each}
    </div>
    <button class="btn-primary" onclick={applyPicker}>Done</button>
  </div>
</Sheet>

<style>
  .sub-head {
    position: sticky;
    top: var(--lib-head, 0px);
    z-index: 4;
    background: var(--bg);
    margin: 0 calc(-20px - var(--safe-right)) 0 calc(-20px - var(--safe-left));
    padding: 0 calc(20px + var(--safe-right)) 0 calc(20px + var(--safe-left));
  }
  .sub-head .screen-header { margin: 4px 0 0; }
  .name {
    flex: 1;
    min-width: 0;
    background: none;
    border: 0;
    outline: none;
    font-size: 24px;
    font-weight: 700;
    padding: 4px 0;
    border-bottom: 1px dashed transparent;
  }
  .name:focus { border-bottom-color: var(--line); }
  .head { display: flex; align-items: center; gap: 12px; margin: 0; padding: 2px 0 10px; }
  .head .count { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .head .btn-secondary { display: inline-flex; align-items: center; gap: 4px; flex: none; }
  .compact-toggle { display: flex; align-items: center; gap: 6px; color: var(--text-2); font-size: 14px; min-height: 40px; flex: none; }
  .compact-toggle input { width: 18px; height: 18px; accent-color: var(--accent); margin: 0; }
  .item { gap: 2px; padding: 4px 6px; min-height: 60px; position: relative; transition: transform 0.18s ease, box-shadow 0.15s, background 0.15s; }
  .dropping .item { transition: none; }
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
    z-index: 3;
    transition: box-shadow 0.15s, background 0.15s;
    background: var(--card-2);
    border-radius: 12px;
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
  .options .row { min-height: 44px; padding: 4px 14px; gap: 12px; }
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
