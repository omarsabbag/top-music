<script lang="ts">
  import { songTitle, neighbors, orderedSongIds } from '../lib/library/order'
  import { navigate } from '../lib/router.svelte'
  import type { LiveFrom } from '../lib/router'
  import { editTarget, resolveSettings } from '../lib/settings/resolve'
  import { activeSkin, app, mutate, session } from '../lib/state.svelte'
  import Live from './Live.svelte'

  let { songId, from }: { songId: string; from: LiveFrom } = $props()

  const song = $derived(app.songs.find((s) => s.id === songId))
  const skin = $derived(activeSkin())
  const settings = $derived(song ? resolveSettings(song.settings, skin) : null)
  const order = $derived(orderedSongIds(from, app.songs, app.setlists))
  const nb = $derived(neighbors(order, songId))

  // Resume where the musician left off when coming back from Settings for this song.
  // svelte-ignore state_referenced_locally
  const startAt = session.resume?.songId === songId ? session.resume.progress : 0
  session.resume = null

  const go = (id: string | null) => id && navigate({ name: 'live', songId: id, from }, true)

  async function onFontSize(pt: number) {
    if (!song) return
    if (skin && editTarget('fontSize', skin) === 'skin') {
      await mutate((s) => s.saveSkin({ ...skin, overrides: { ...skin.overrides, fontSize: pt } }))
    } else {
      await mutate((s) => s.saveSong({ ...song, settings: { ...song.settings, fontSize: pt } }))
    }
  }
</script>

{#if song && settings}
  {#key song.id}
    <Live
      body={song.body}
      {settings}
      accent={app.settings.accentColor}
      title={songTitle(song)}
      keyMap={app.settings.keyMap}
      hasPrev={nb.prev !== null}
      hasNext={nb.next !== null}
      onPrev={() => go(nb.prev)}
      onNext={() => go(nb.next)}
      onBack={() => navigate(typeof from === 'object' ? { name: 'setlist', setlistId: from.setlistId } : { name: 'library' })}
      {startAt}
      onOpenSettings={(progress) => {
        session.resume = { songId: song.id, progress }
        navigate({ name: 'settings', songId: song.id })
      }}
      {onFontSize}
    />
  {/key}
{:else}
  <div class="screen">
    <p class="subtle">This song no longer exists.</p>
    <button class="btn-secondary" onclick={() => navigate({ name: 'library' }, true)}>Back to library</button>
  </div>
{/if}
