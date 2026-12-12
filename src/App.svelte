<script lang="ts">
  import { onMount } from 'svelte'
  import { installKeyboardFix } from './lib/device/keyboardFix'
  import { actionForKey } from './lib/input/keys'
  import { router } from './lib/router.svelte'
  import { app, db, initApp, session } from './lib/state.svelte'
  import UpdatePrompt from './components/UpdatePrompt.svelte'
  import Debug from './screens/Debug.svelte'
  import Library from './screens/Library.svelte'
  import SetlistEditor from './screens/SetlistEditor.svelte'
  import LiveRoute from './screens/LiveRoute.svelte'
  import PedalSettings from './screens/PedalSettings.svelte'
  import { onColor } from './lib/settings/contrast'
  import Settings from './screens/Settings.svelte'
  import SkinEditor from './screens/SkinEditor.svelte'
  import Skins from './screens/Skins.svelte'
  import Sync from './screens/Sync.svelte'
  import SongEditor from './screens/SongEditor.svelte'

  let isDebug = $state(location.hash === '#/debug')

  onMount(() => {
    void initApp()
    const onHash = () => (isDebug = location.hash === '#/debug')
    addEventListener('hashchange', onHash)
    const removeKeyboardFix = installKeyboardFix()
    return () => {
      removeEventListener('hashchange', onHash)
      removeKeyboardFix()
    }
  })

  // Any mapped pedal key, on any screen, proves the pedal is connected.
  function onKeyDown(e: KeyboardEvent) {
    if (app.ready && actionForKey(app.settings.keyMap, e.key)) {
      const t = e.target as HTMLElement | null
      if (!t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) session.pedalSeen = true
    }
  }

  // Persist "wake hint shown" once the show screen sets it.
  $effect(() => {
    if (app.ready && session.wakeHintShown && !app.device.wakeHintShown) {
      void db().saveDeviceState({ ...app.device, wakeHintShown: true })
      app.device.wakeHintShown = true
    }
  })

  const route = $derived(router.route)

  // Interface color drives every accent in the app (buttons, tabs, links, icons).
  $effect(() => {
    const c = app.settings.accentColor
    document.documentElement.style.setProperty('--accent', c)
    document.documentElement.style.setProperty('--on-accent', onColor(c))
  })
</script>

<svelte:window onkeydown={onKeyDown} />

{#if isDebug}
  <Debug />
{:else if app.error}
  <div class="screen">
    <h1>Storage unavailable</h1>
    <p class="subtle">{app.error}</p>
    <p class="subtle">Private browsing can block saving. Open the app from the Home Screen.</p>
  </div>
{:else if !app.ready}
  <div class="screen"></div>
{:else if route.name === 'live'}
  <LiveRoute songId={route.songId} from={route.from} />
{:else if route.name === 'songEdit'}
  {#key route.songId}<SongEditor songId={route.songId} />{/key}
{:else if route.name === 'setlist' || route.name === 'setlistEdit'}
  {#key route.setlistId}<SetlistEditor setlistId={route.setlistId} />{/key}
{:else if route.name === 'settings'}
  {#key route.songId}<Settings songId={route.songId} />{/key}
{:else if route.name === 'pedal'}
  <PedalSettings />
{:else if route.name === 'sync'}
  <Sync />
{:else if route.name === 'skins'}
  <Skins />
{:else if route.name === 'skinEdit'}
  {#key route.skinId}<SkinEditor skinId={route.skinId} />{/key}
{:else}
  <Library />
{/if}

<UpdatePrompt hidden={route.name === 'live'} />

{#if session.toast}
  <div class="toast" role="status">{session.toast}</div>
{/if}
