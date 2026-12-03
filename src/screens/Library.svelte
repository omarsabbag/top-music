<script lang="ts">
  import Icon from '../components/Icon.svelte'
  import Sheet from '../components/Sheet.svelte'
  import TabBar from '../components/TabBar.svelte'
  import type { Setlist, Song } from '../lib/db/types'
  import { orderedSongIds, setlistTotal, songMeta, songTitle } from '../lib/library/order'
  import { navigate } from '../lib/router.svelte'
  import type { LiveFrom } from '../lib/router'
  import { needsReminder } from '../lib/sync/actions'
  import { pendingIdSet } from '../lib/sync/backup'
  import { readSongFiles, SONG_FILE_ACCEPT } from '../lib/sync/files'
  import { app, mutate, session, toast } from '../lib/state.svelte'
  import { formatDuration } from '../lib/time/duration'

  type Tab = 'setlists' | 'all' | 'favorites'
  let tab = $state<Tab>((sessionStorage.getItem('tm.tab') as Tab) || 'setlists')
  let query = $state('')
  let addOpen = $state(false)
  let fileInput: HTMLInputElement

  $effect(() => sessionStorage.setItem('tm.tab', tab))

  const byId = $derived(new Map(app.songs.map((s) => [s.id, s])))
  const pending = $derived(pendingIdSet(app, app.device))
  const remind = $derived(
    needsReminder(
      [...app.songs, ...app.setlists, ...app.skins].filter((r) => pending.has(r.id)).map((r) => r.updatedAt),
      app.device.lastExportAt,
    ),
  )
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

  const songsFor = (from: LiveFrom) =>
    orderedSongIds(from, app.songs, app.setlists).map((id) => byId.get(id)!)

  const searchResults = $derived.by(() => {
    const q = norm(query.trim())
    if (!q) return null
    const songs = songsFor('all').filter((s) => {
      const m = songMeta(s)
      return norm(m.title ?? '').includes(q) || norm(m.artist ?? '').includes(q)
    })
    const setlists = app.setlists.filter((l) => norm(l.name).includes(q))
    return { songs, setlists }
  })

  function subtitle(song: Song): string {
    const m = songMeta(song)
    const parts = [m.key, m.duration ? formatDuration(m.duration) : null, !m.key && !m.duration ? m.artist : null]
    return parts.filter(Boolean).join(' · ')
  }

  function open(song: Song, from: LiveFrom) {
    navigate({ name: 'live', songId: song.id, from })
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
    return `${n} song${n === 1 ? '' : 's'}${total ? ` · ${Math.round(total / 60)} min` : ''}`
  }
</script>

{#snippet songRow(song: Song, from: LiveFrom, index: number | null)}
  <div class="row song">
    {#if index !== null}<span class="num">{String(index + 1).padStart(2, '0')}</span>{/if}
    <button class="grow open" onclick={() => open(song, from)}>
      <div class="title">
        {songTitle(song)}
        {#if pending.has(song.id)}<span class="pending" title="Changed since last sync"><Icon name="sync" size={15} /></span>{/if}
      </div>
      <div class="meta">{subtitle(song)}</div>
    </button>
    <button class="icon-btn" class:fav={song.favorite} onclick={() => toggleFavorite(song)} aria-label={song.favorite ? 'Remove from favorites' : 'Add to favorites'}>
      <Icon name={song.favorite ? 'starFilled' : 'star'} size={22} />
    </button>
    <button class="icon-btn" onclick={() => navigate({ name: 'songEdit', songId: song.id })} aria-label="Edit song">
      <Icon name="edit" size={22} />
    </button>
  </div>
{/snippet}

{#snippet setlistBlock(list: Setlist)}
  {@const songs = songsFor({ setlistId: list.id })}
  <div class="setlist">
    <div class="setlist-head">
      <div class="grow">
        <h2>
          {list.name || 'Untitled setlist'}
          {#if pending.has(list.id)}<span class="pending"><Icon name="sync" size={16} /></span>{/if}
        </h2>
        <div class="subtle">{setlistMeta(list)}</div>
      </div>
      <button class="link" onclick={() => navigate({ name: 'setlistEdit', setlistId: list.id })}>Edit</button>
    </div>
    {#if songs.length}
      <div class="list">
        {#each songs as song, i (song.id + i)}
          <div class="row song" class:first={i === 0}>
            <span class="num">{String(i + 1).padStart(2, '0')}</span>
            <button class="grow open" onclick={() => open(song, { setlistId: list.id })}>
              <div class="title">{songTitle(song)}</div>
              <div class="meta">{subtitle(song)}</div>
            </button>
            <span class="go" aria-hidden="true"><Icon name={i === 0 ? 'play' : 'chevron'} size={22} /></span>
          </div>
        {/each}
      </div>
    {:else}
      <p class="subtle empty">No songs yet. Tap Edit to add some.</p>
    {/if}
  </div>
{/snippet}

<div class="screen">
  <div class="top">
    <span class="eyebrow">Top Music</span>
    <button class="sync-chip" onclick={() => navigate({ name: 'settings', songId: null })} class:has={pending.size > 0}>
      <Icon name="sync" size={16} /> Sync{pending.size ? ` · ${pending.size}` : ''}
    </button>
  </div>

  {#if remind}
    <button class="reminder" onclick={() => navigate({ name: 'settings', songId: null })}>
      <Icon name="sync" size={18} /> Not synced for over 2 weeks — tap to back up to iCloud.
    </button>
  {/if}

  <div class="search-row">
    <label class="search">
      <Icon name="search" size={22} />
      <input type="search" placeholder="Find a song or setlist" bind:value={query} />
    </label>
    <button class="add" onclick={() => (addOpen = true)} aria-label="Add"><Icon name="plus" size={28} /></button>
  </div>

  {#if searchResults}
    {#if searchResults.setlists.length}
      <div class="section-title">Setlists</div>
      <div class="card">
        {#each searchResults.setlists as list (list.id)}
          <button class="row" onclick={() => navigate({ name: 'setlistEdit', setlistId: list.id })}>
            <span class="grow title">{list.name}</span><Icon name="chevron" size={20} />
          </button>
        {/each}
      </div>
    {/if}
    <div class="section-title">Songs</div>
    {#if searchResults.songs.length}
      <div class="list">
        {#each searchResults.songs as song (song.id)}{@render songRow(song, 'all', null)}{/each}
      </div>
    {:else}
      <p class="subtle">No songs match “{query}”.</p>
    {/if}
  {:else}
    <div class="pill-tabs">
      <button class:active={tab === 'setlists'} onclick={() => (tab = 'setlists')}>Setlists</button>
      <button class:active={tab === 'all'} onclick={() => (tab = 'all')}>All songs</button>
      <button class:active={tab === 'favorites'} onclick={() => (tab = 'favorites')}>Favorites</button>
    </div>

    {#if tab === 'setlists'}
      {#each app.setlists as list (list.id)}
        {@render setlistBlock(list)}
      {:else}
        <p class="subtle empty">No setlists yet.</p>
        <button class="btn-secondary" onclick={() => navigate({ name: 'setlistEdit', setlistId: 'new' })}>New setlist</button>
      {/each}
    {:else}
      {@const songs = songsFor(tab)}
      {#if songs.length}
        <div class="list">
          {#each songs as song (song.id)}{@render songRow(song, tab, null)}{/each}
        </div>
      {:else}
        <p class="subtle empty">{tab === 'favorites' ? 'Tap the star on a song to add it here.' : 'No songs yet. Tap + to add one.'}</p>
      {/if}
    {/if}
  {/if}

  <div class="pedal-strip">
    <Icon name="pedal" size={24} />
    <span class="grow">{session.pedalSeen ? 'Pedal connected' : 'Pedal'}</span>
    <span class="state" class:on={session.pedalSeen}>{session.pedalSeen ? 'Ready to play' : 'Press it to check'}</span>
  </div>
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
  .top { display: flex; align-items: center; justify-content: space-between; min-height: 44px; }
  .sync-chip {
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
  }
  .sync-chip.has { color: var(--accent); }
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
  .search-row { display: flex; gap: 12px; align-items: center; margin-top: 8px; }
  .search {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 14px;
    height: 52px;
    border-radius: var(--radius);
    background: var(--card);
    color: var(--text-2);
  }
  .search input { flex: 1; min-width: 0; background: none; border: 0; outline: none; font-size: 17px; }
  .add {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: var(--accent);
    color: var(--on-accent);
    display: grid;
    place-items: center;
    flex: none;
  }
  .setlist { margin-bottom: 28px; }
  .setlist-head { display: flex; align-items: flex-end; gap: 12px; margin-bottom: 10px; }
  .setlist-head .grow { flex: 1; min-width: 0; }
  h2 { margin: 0 0 4px; font-size: 26px; font-weight: 600; }
  .link { color: var(--accent); font-size: 17px; min-width: 0; }
  .list { display: flex; flex-direction: column; gap: 2px; }
  .song { padding: 6px 4px 6px 12px; border-radius: var(--radius); }
  .song.first { background: var(--card); }
  .song.first .num, .song.first .go { color: var(--accent); }
  .num { color: var(--text-2); font-size: 15px; width: 26px; font-variant-numeric: tabular-nums; }
  .open { text-align: left; min-width: 0; padding: 4px 0; }
  .go { color: var(--text-2); display: grid; place-items: center; width: 40px; }
  .icon-btn { color: var(--text-2); display: grid; place-items: center; }
  .icon-btn.fav { color: var(--accent); }
  .pending { color: var(--accent); display: inline-flex; vertical-align: middle; margin-left: 6px; }
  .empty { margin: 8px 0 16px; }
  .pedal-strip {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 32px;
    padding: 14px 16px;
    border-radius: var(--radius);
    background: var(--card);
    color: var(--text-2);
  }
  .pedal-strip .grow { flex: 1; color: var(--text); font-weight: 500; }
  .pedal-strip .state.on { color: var(--accent); }
  .sheet-menu { margin-bottom: 8px; background: var(--card-2); }
  .cancel { width: 100%; min-height: 52px; }
</style>
