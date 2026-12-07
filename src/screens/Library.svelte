<script lang="ts">
  import Icon from '../components/Icon.svelte'
  import Sheet from '../components/Sheet.svelte'
  import TabBar from '../components/TabBar.svelte'
  import type { Setlist, Song } from '../lib/db/types'
  import { orderedSongIds, setlistTotal, songMeta, songTitle } from '../lib/library/order'
  import { parseSortPrefs, SORT_LABELS, sortSetlists, sortSongs, type SortKey } from '../lib/library/sort'
  import { navigate, navigateSlide } from '../lib/router.svelte'
  import type { LiveFrom } from '../lib/router'
  import { needsReminder } from '../lib/sync/actions'
  import { pendingIdSet } from '../lib/sync/backup'
  import { readSongFiles, SONG_FILE_ACCEPT } from '../lib/sync/files'
  import { app, mutate, session, toast } from '../lib/state.svelte'
  import { formatDuration, formatHoursMinutes } from '../lib/time/duration'

  import { flushSync, onMount, tick } from 'svelte'
  import { slide } from 'svelte/transition'

  type Tab = 'setlists' | 'all' | 'favorites'
  const TABS: Tab[] = ['all', 'favorites', 'setlists']
  const savedTab = sessionStorage.getItem('tm.tab') as Tab
  let tab = $state<Tab>(TABS.includes(savedTab) ? savedTab : 'all')
  let query = $state('')
  // The search bar is hidden until the magnifier at the top right is tapped.
  let searchOpen = $state(false)
  let addOpen = $state(false)
  let fileInput: HTMLInputElement
  let searchInput: HTMLInputElement | undefined = $state()

  const SORT_KEYS = Object.keys(SORT_LABELS) as SortKey[]
  // Each tab keeps its own sort and inverted choice.
  let prefs = $state(parseSortPrefs(localStorage.getItem('tm.sortPrefs')))
  const sortKey = $derived(prefs[tab].key)
  const inverted = $derived(prefs[tab].inverted)
  const setSort = (key: SortKey) => (prefs[tab] = { ...prefs[tab], key })
  const setInverted = (on: boolean) => (prefs[tab] = { ...prefs[tab], inverted: on })

  // Compact view, per tab: titles only, short rows. Remembered on this device.
  let compactTabs = $state(parseCompact(localStorage.getItem('tm.libraryCompact')))
  const compact = $derived(compactTabs[tab])
  $effect(() => localStorage.setItem('tm.libraryCompact', JSON.stringify(compactTabs)))
  function parseCompact(raw: string | null): Record<Tab, boolean> {
    // Older versions saved '1' / '0' for All songs only.
    const out: Record<Tab, boolean> = { all: raw === '1', favorites: false, setlists: false }
    try {
      const v = JSON.parse(raw ?? '')
      if (v && typeof v === 'object') for (const t of TABS) out[t] = v[t] === true
    } catch {
      /* keep defaults */
    }
    return out
  }

  // Coming back from a setlist: return to where the list was.
  onMount(() => {
    const y = Number(sessionStorage.getItem('tm.libScroll') ?? 0)
    sessionStorage.removeItem('tm.libScroll')
    if (y) void tick().then(() => scrollTo(0, y))
  })
  function openSetlist(id: string) {
    sessionStorage.setItem('tm.libScroll', String(scrollY))
    navigateSlide({ name: 'setlist', setlistId: id }, 'forward')
  }
  $effect(() => sessionStorage.setItem('tm.tab', tab))
  $effect(() => localStorage.setItem('tm.sortPrefs', JSON.stringify(prefs)))

  const byId = $derived(new Map(app.songs.map((s) => [s.id, s])))
  const pending = $derived(pendingIdSet(app, app.device))
  const remind = $derived(
    needsReminder(
      [...app.songs, ...app.setlists, ...app.skins].filter((r) => pending.has(r.id)).map((r) => r.updatedAt),
      app.device.lastExportAt,
    ),
  )
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

  const songsFor = (from: 'all' | 'favorites') =>
    sortSongs(orderedSongIds(from, app.songs, app.setlists).map((id) => byId.get(id)!), sortKey, inverted)
  const setlists = $derived(sortSetlists(app.setlists, sortKey, inverted))

  const searchResults = $derived.by(() => {
    const q = norm(query.trim())
    if (!q) return null
    const songs = songsFor('all').filter((s) => {
      const m = songMeta(s)
      return norm(m.title ?? '').includes(q) || norm(m.artist ?? '').includes(q)
    })
    return { songs, setlists: setlists.filter((l) => norm(l.name).includes(q)) }
  })

  function openSearch() {
    // Render the bar now so the keyboard can open in the same tap (iOS needs that).
    flushSync(() => (searchOpen = true))
    searchInput?.focus()
  }
  function closeSearch() {
    query = ''
    searchInput?.blur()
    searchOpen = false
  }

  function subtitle(song: Song): string {
    const m = songMeta(song)
    const parts = [m.key, m.duration ? formatDuration(m.duration) : null, !m.key && !m.duration ? m.artist : null]
    return parts.filter(Boolean).join(' · ')
  }

  async function toggleFavorite(song: Song) {
    await mutate((s) => s.saveSong({ ...song, favorite: !song.favorite }))
  }

  async function importFiles(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const files = [...(input.files ?? [])]
    input.value = ''
    if (!files.length) return
    const bodies = await readSongFiles(files)
    await mutate(async (s) => {
      for (const b of bodies) await s.createSong(b)
    })
    toast(`${bodies.length} song${bodies.length === 1 ? '' : 's'} imported`)
    tab = 'all'
  }

  function setlistMeta(list: Setlist): string {
    const n = orderedSongIds({ setlistId: list.id }, app.songs, app.setlists).length
    const total = setlistTotal(list.songIds, app.songs)
    return `${n} song${n === 1 ? '' : 's'}${total ? ` · ${formatHoursMinutes(total)}` : ''}`
  }
</script>

{#snippet songRow(song: Song, from: LiveFrom, small = false)}
  <div class="row song">
    <button class="grow open" onclick={() => navigate({ name: 'live', songId: song.id, from })}>
      <div class="title">
        {songTitle(song)}
        {#if pending.has(song.id)}<span class="pending" title="Changed since last sync"><Icon name="sync" size={15} /></span>{/if}
      </div>
      {#if !small}<div class="meta">{subtitle(song)}</div>{/if}
    </button>
    <button class="icon-btn" class:fav={song.favorite} onclick={() => toggleFavorite(song)} aria-label={song.favorite ? 'Remove from favorites' : 'Add to favorites'}>
      <Icon name={song.favorite ? 'starFilled' : 'star'} size={22} />
    </button>
    <button class="icon-btn" onclick={() => navigate({ name: 'songEdit', songId: song.id })} aria-label="Edit song">
      <Icon name="edit" size={22} />
    </button>
  </div>
{/snippet}

{#snippet setlistRow(list: Setlist, small = false)}
  <button class="row setlist" onclick={() => openSetlist(list.id)}>
    <span class="grow">
      <span class="title">
        {list.name || 'Untitled setlist'}
        {#if pending.has(list.id)}<span class="pending"><Icon name="sync" size={15} /></span>{/if}
      </span>
      {#if !small}<span class="meta">{setlistMeta(list)}</span>{/if}
    </span>
    <span class="chev"><Icon name="chevron" size={20} /></span>
  </button>
{/snippet}

<div class="screen">
  <!-- Stays at the top while the list scrolls. -->
  <div class="sticky-head">
  <div class="top">
    <button class="add" onclick={() => (addOpen = true)} aria-label="Add"><Icon name="plus" size={22} /></button>
    <span class="eyebrow">Top Music</span>
    <button class="chip pedal" onclick={() => navigate({ name: 'pedal' })} aria-label="Pedal settings" title={session.pedalSeen ? 'Pedal connected' : 'Pedal'}>
      <Icon name="pedal" size={18} /><span class="dot" class:on={session.pedalSeen}></span>
    </button>
    <button class="search-btn" class:on={searchOpen} onclick={() => (searchOpen ? closeSearch() : openSearch())} aria-label={searchOpen ? 'Close search' : 'Search'}>
      <Icon name="search" size={22} />
    </button>
  </div>

  {#if remind}
    <button class="reminder" onclick={() => navigate({ name: 'sync' })}>
      <Icon name="sync" size={18} /> Not synced for over 2 weeks — tap to back up to iCloud.
    </button>
  {/if}

  {#if searchOpen}
  <div class="search-row" transition:slide={{ duration: 180 }}>
    <label class="search">
      <Icon name="search" size={20} />
      <input
        bind:this={searchInput}
        type="search"
        enterkeyhint="search"
        placeholder="Find a song or setlist"
        bind:value={query}
        onkeydown={(e) => e.key === 'Enter' && searchInput?.blur()}
      />
      {#if query}
        <button class="clear" onclick={() => { query = ''; searchInput?.focus() }} aria-label="Clear search"><Icon name="close" size={18} /></button>
      {/if}
    </label>
    <button class="close-search" onmousedown={(e) => e.preventDefault()} onclick={closeSearch}>Close</button>
  </div>
  {/if}

  {#if !searchResults}
    <div class="pill-tabs tabs">
      <button class:active={tab === 'all'} onclick={() => (tab = 'all')}>All songs</button>
      <button class:active={tab === 'favorites'} onclick={() => (tab = 'favorites')}>Favorites</button>
      <button class:active={tab === 'setlists'} onclick={() => (tab = 'setlists')}>Setlists</button>
    </div>

    <div class="sort">
      <label class="sort-by">
        <span>Sort</span>
        <select value={sortKey} onchange={(e) => setSort(e.currentTarget.value as SortKey)} aria-label="Sort by">
          {#each SORT_KEYS as k (k)}<option value={k}>{SORT_LABELS[k]}</option>{/each}
        </select>
        <Icon name="down" size={16} />
      </label>
      <span class="checks">
        <label class="inv">
          <input type="checkbox" checked={inverted} onchange={(e) => setInverted(e.currentTarget.checked)} />
          <span>Invert</span>
        </label>
        <label class="inv">
          <input type="checkbox" checked={compact} onchange={(e) => (compactTabs[tab] = e.currentTarget.checked)} />
          <span>Compact</span>
        </label>
      </span>
    </div>
  {/if}
  </div>

  {#if searchResults}
    {#if searchResults.setlists.length}
      <div class="section-title">Setlists</div>
      <div class="list">
        {#each searchResults.setlists as list (list.id)}{@render setlistRow(list)}{/each}
      </div>
    {/if}
    <div class="section-title">Songs</div>
    {#if searchResults.songs.length}
      <div class="list">
        {#each searchResults.songs as song (song.id)}{@render songRow(song, 'all')}{/each}
      </div>
    {:else}
      <p class="subtle">No songs match “{query}”.</p>
    {/if}
  {:else}
    {#if tab === 'setlists'}
      {#if setlists.length}
        <div class="list" class:compact>
          {#each setlists as list (list.id)}{@render setlistRow(list, compact)}{/each}
        </div>
      {:else}
        <p class="subtle empty">No setlists yet.</p>
        <button class="btn-secondary" onclick={() => navigate({ name: 'setlistEdit', setlistId: 'new' })}>New setlist</button>
      {/if}
    {:else}
      {@const songs = songsFor(tab)}
      {#if songs.length}
        <div class="list" class:compact>
          {#each songs as song (song.id)}{@render songRow(song, tab, compact)}{/each}
        </div>
      {:else}
        <p class="subtle empty">{tab === 'favorites' ? 'Tap the star on a song to add it here.' : 'No songs yet. Tap + to add one.'}</p>
      {/if}
    {/if}
  {/if}
</div>

<input bind:this={fileInput} type="file" accept={SONG_FILE_ACCEPT} multiple hidden onchange={importFiles} />

<Sheet open={addOpen} onClose={() => (addOpen = false)}>
  <div class="card sheet-menu">
    <button class="row" onclick={() => { addOpen = false; navigate({ name: 'songEdit', songId: 'new' }) }}>
      <Icon name="edit" size={22} /><span class="grow">New song</span>
    </button>
    <button class="row" onclick={() => { addOpen = false; navigate({ name: 'setlistEdit', setlistId: 'new' }) }}>
      <Icon name="list" size={22} /><span class="grow">New setlist</span>
    </button>
    <button class="row" onclick={() => { addOpen = false; fileInput.click() }}>
      <Icon name="file" size={22} /><span class="grow">Import files (.txt, .cho)</span>
    </button>
  </div>
  <button class="btn-secondary cancel" onclick={() => (addOpen = false)}>Cancel</button>
</Sheet>

<TabBar current="library" />

<style>
  .top { display: flex; align-items: center; gap: 8px; min-height: 44px; }
  .top .eyebrow { flex: 1; min-width: 0; white-space: nowrap; }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    min-width: 0;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--card);
    color: var(--text-2);
    font-size: 14px;
    font-weight: 500;
    white-space: nowrap;
  }
  .chip.pedal { padding: 0 10px; gap: 5px; }
  .search-btn { display: grid; place-items: center; min-width: 40px; color: var(--text-2); flex: none; }
  .search-btn.on { color: var(--accent); }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--text-2); opacity: 0.5; }
  .dot.on { background: var(--accent); opacity: 1; }
  .reminder {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    margin-top: 8px;
    padding: 10px 14px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--accent) 15%, transparent);
    color: var(--accent);
    font-size: 14px;
    text-align: left;
  }
  .search-row { display: flex; gap: 10px; align-items: center; margin-top: 8px; }
  .search {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 6px 0 14px;
    height: 48px;
    border-radius: var(--radius);
    background: var(--card);
    color: var(--text-2);
  }
  .search input { flex: 1; min-width: 0; width: 100%; background: none; border: 0; outline: none; font-size: 17px; }
  .search input::-webkit-search-cancel-button { display: none; }
  .clear { min-width: 36px; min-height: 36px; display: grid; place-items: center; color: var(--text-2); }
  .close-search { color: var(--accent); font-size: 16px; min-width: 0; padding: 0 2px; flex: none; }
  .add {
    width: 36px;
    height: 36px;
    min-width: 36px;
    min-height: 36px;
    margin-right: 4px;
    border-radius: 50%;
    background: var(--accent);
    color: var(--on-accent);
    display: grid;
    place-items: center;
    flex: none;
  }
  .tabs { margin: 12px 0 8px; }
  .sort {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 2px 12px;
    margin-bottom: 4px;
    border-bottom: 1px solid var(--line);
    font-size: 14px;
  }
  .sort-by { display: flex; align-items: center; gap: 6px; color: var(--text-2); min-width: 0; }
  .sort-by select {
    appearance: none;
    background: none;
    border: 0;
    color: var(--text);
    font-size: 14px;
    font-weight: 500;
    padding: 6px 0;
    min-width: 0;
    text-overflow: ellipsis;
  }
  .checks { display: flex; align-items: center; gap: 14px; flex: none; }
  .inv { display: flex; align-items: center; gap: 6px; color: var(--text-2); min-height: 32px; }
  .inv input { width: 18px; height: 18px; accent-color: var(--accent); margin: 0; }
  .list { display: flex; flex-direction: column; }
  .list > :global(.row + .row) { border-top: 1px solid var(--line); }
  .song { padding: 6px 0 6px 4px; gap: 0; }
  .song .open { margin-right: 4px; }
  .song .title { font-size: 19px; }
  /* Compact: title only, rows as short as is still safe to tap. */
  .compact .song { min-height: 44px; padding: 0 0 0 4px; }
  .compact .song :global(button) { min-height: 40px; }
  .compact .open { padding: 0; }
  .compact .setlist { min-height: 44px; padding: 0 4px; }
  .setlist { padding: 10px 4px; }
  .setlist .grow { display: flex; flex-direction: column; }
  .setlist .title { font-size: 20px; font-weight: 600; }
  .chev { color: var(--text-2); display: grid; place-items: center; }
  .open { text-align: left; min-width: 0; padding: 4px 0; }
  .icon-btn { color: var(--text-2); display: grid; place-items: center; min-width: 36px; width: 36px; }
  .icon-btn.fav { color: var(--accent); }
  .pending { color: var(--accent); display: inline-flex; vertical-align: middle; margin-left: 6px; }
  .empty { margin: 8px 0 16px; }
  .sheet-menu { margin-bottom: 8px; background: var(--card-2); }
  .cancel { width: 100%; min-height: 52px; }
</style>
