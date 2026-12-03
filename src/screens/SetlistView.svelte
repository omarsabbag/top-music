<script lang="ts">
  import Icon from '../components/Icon.svelte'
  import type { Song } from '../lib/db/types'
  import { orderedSongIds, setlistTotal, songMeta, songTitle } from '../lib/library/order'
  import { navigate } from '../lib/router.svelte'
  import { app } from '../lib/state.svelte'
  import { formatDuration } from '../lib/time/duration'

  let { setlistId }: { setlistId: string } = $props()

  const list = $derived(app.setlists.find((l) => l.id === setlistId && l.deletedAt === null))
  const byId = $derived(new Map(app.songs.map((s) => [s.id, s])))
  const songs = $derived(list ? orderedSongIds({ setlistId: list.id }, app.songs, app.setlists).map((id) => byId.get(id)!) : [])
  const total = $derived(list ? setlistTotal(list.songIds, app.songs) : 0)

  function subtitle(song: Song): string {
    const m = songMeta(song)
    return [m.key, m.duration ? formatDuration(m.duration) : null].filter(Boolean).join(' · ')
  }
</script>

<div class="screen slide-in">
  <div class="screen-header">
    <button onclick={() => navigate({ name: 'library' })} aria-label="Back"><Icon name="back" /></button>
    <h1 class="name">{list?.name || 'Setlist'}</h1>
    {#if list}<button class="action" onclick={() => navigate({ name: 'setlistEdit', setlistId: list.id })}>Edit</button>{/if}
  </div>

  {#if !list}
    <p class="subtle">This setlist no longer exists.</p>
  {:else}
    <p class="subtle">{songs.length} song{songs.length === 1 ? '' : 's'}{total ? ` · ${Math.round(total / 60)} min` : ''}</p>
    {#if songs.length}
      <div class="card list">
        {#each songs as song, i (song.id + i)}
          <button class="row" class:first={i === 0} onclick={() => navigate({ name: 'live', songId: song.id, from: { setlistId: list.id } })}>
            <span class="num">{String(i + 1).padStart(2, '0')}</span>
            <span class="grow">
              <span class="title">{songTitle(song)}</span>
              {#if subtitle(song)}<span class="meta">{subtitle(song)}</span>{/if}
            </span>
            <span class="go"><Icon name={i === 0 ? 'play' : 'chevron'} size={22} /></span>
          </button>
        {/each}
      </div>
    {:else}
      <p class="subtle">No songs yet. Tap Edit to add some.</p>
    {/if}
  {/if}
</div>

<style>
  .name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .list { margin-top: 12px; overflow: hidden; }
  .grow { display: flex; flex-direction: column; }
  .num { color: var(--text-2); font-size: 15px; width: 26px; font-variant-numeric: tabular-nums; }
  .go { color: var(--text-2); display: grid; place-items: center; }
  .first .num, .first .go { color: var(--accent); }
</style>
