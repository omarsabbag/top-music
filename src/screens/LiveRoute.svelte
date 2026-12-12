<script lang="ts">
  import { rememberPlayed } from '../lib/library/lastPlayed'
  import { songTitle, neighbors, orderedSongIds } from '../lib/library/order'
  import { navigate } from '../lib/router.svelte'
  import type { LiveFrom } from '../lib/router'
  import { editTarget, resolveSettings } from '../lib/settings/resolve'
  import { activeSkin, app, mutate, session, toast } from '../lib/state.svelte'
  import Live from './Live.svelte'

  let { songId, from }: { songId: string; from: LiveFrom } = $props()

  const song = $derived(app.songs.find((s) => s.id === songId))
  const skin = $derived(activeSkin())
  const settings = $derived(song ? resolveSettings(song.settings, skin) : null)
  const order = $derived(orderedSongIds(from, app.songs, app.setlists))
  const nb = $derived(neighbors(order, songId))
  // In a setlist the footer shows the song number and how many are left.
  const position = $derived.by(() => {
    const i = typeof from === 'object' ? order.indexOf(songId) : -1
    return i < 0 ? null : { index: i + 1, remaining: order.length - i - 1 }
  })

  // Settings › "Lyrics always open at the top" (on by default). When it is off, coming back
  // from Edit or Settings resumes where the song was.
  // svelte-ignore state_referenced_locally
  const startAt = app.settings.openAtTop !== false ? 0 : session.resume?.songId === songId ? session.resume.progress : 0
  session.resume = null

  // Remember where the show is, per setlist (shown on the setlist page).
  $effect(() => {
    if (typeof from === 'object' && song) rememberPlayed(from.setlistId, song.id)
  })

  const go = (id: string | null) => id && navigate({ name: 'live', songId: id, from }, true)

  // Text size from the show screen is saved to this song only.
  async function onFontSize(pt: number) {
    if (!song) return
    await mutate((s) => s.saveSong({ ...song, settings: { ...song.settings, fontSize: pt } }))
    if (skin && editTarget('fontSize', skin) === 'skin') toast(`Saved to this song — skin “${skin.name}” sets the size while it is on`)
  }

  async function selectSkin(id: string | null) {
    await mutate((s) => s.saveAppSettings({ ...app.settings, activeSkinId: id }))
  }

  const remember = (progress: number) => (session.resume = { songId, progress })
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
      {position}
      onOpenSettings={(progress) => {
        remember(progress)
        navigate({ name: 'settings', songId: song.id })
      }}
      onEdit={(progress) => {
        remember(progress)
        navigate({ name: 'songEdit', songId: song.id })
      }}
      skins={app.skins}
      activeSkinId={skin?.id ?? null}
      onSelectSkin={selectSkin}
      {onFontSize}
    />
  {/key}
{:else}
  <div class="screen">
    <p class="subtle">This song no longer exists.</p>
    <button class="btn-secondary" onclick={() => navigate({ name: 'library' }, true)}>Back to library</button>
  </div>
{/if}
