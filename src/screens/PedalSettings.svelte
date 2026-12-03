<script lang="ts">
  import Icon from '../components/Icon.svelte'
  import { ACTION_LABELS, ACTIONS, assignKey, DEFAULT_KEYMAP, keyLabel, type Action } from '../lib/input/keys'
  import { navigate } from '../lib/router.svelte'
  import { app, mutate, session, toast } from '../lib/state.svelte'

  let capturing = $state<Action | null>(null)

  function onKeyDown(e: KeyboardEvent) {
    if (!capturing) return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Escape') {
      capturing = null
      return
    }
    const action = capturing
    capturing = null
    session.pedalSeen = true
    void mutate((s) => s.saveAppSettings({ ...app.settings, keyMap: assignKey(app.settings.keyMap, action, e.key) }))
    toast(`${keyLabel(e.key)} → ${ACTION_LABELS[action]}`)
  }

  async function removeKey(action: Action, key: string) {
    const keyMap = { ...app.settings.keyMap, [action]: app.settings.keyMap[action].filter((k) => k !== key) }
    await mutate((s) => s.saveAppSettings({ ...app.settings, keyMap }))
  }

  async function reset() {
    await mutate((s) => s.saveAppSettings({ ...app.settings, keyMap: structuredClone(DEFAULT_KEYMAP) }))
    toast('Controls reset')
  }
</script>

<svelte:window onkeydowncapture={onKeyDown} />

<div class="screen">
  <div class="screen-header">
    <button onclick={() => navigate({ name: 'settings', songId: null })} aria-label="Back"><Icon name="back" /></button>
    <h1>Touch & pedal</h1>
  </div>

  <div class="card touch">
    <p><strong>Tap</strong> the lyrics to play or pause.</p>
    <p><strong>Drag</strong> to move the text; it keeps scrolling from where you let go.</p>
    <p class="subtle">While the lyrics scroll, the on-screen buttons are locked. The pedal always works.</p>
  </div>

  <div class="section-title">Pedal keys</div>
  <p class="subtle">Pair the pedal in iOS Bluetooth settings in keyboard mode. Tap “Learn”, then press the pedal.</p>

  <div class="card">
    {#each ACTIONS as action (action)}
      <div class="row action">
        <div class="grow">
          <div class="title">{ACTION_LABELS[action]}</div>
          <div class="keys">
            {#each app.settings.keyMap[action] as key (key)}
              <button class="key" onclick={() => removeKey(action, key)} aria-label="Remove {keyLabel(key)}">{keyLabel(key)} <Icon name="close" size={14} /></button>
            {:else}
              <span class="subtle">No key</span>
            {/each}
          </div>
        </div>
        <button class="btn-secondary" class:capturing={capturing === action} onclick={() => (capturing = capturing === action ? null : action)}>
          {capturing === action ? 'Press pedal…' : 'Learn'}
        </button>
      </div>
    {/each}
  </div>

  <button class="link" onclick={reset}>Reset to defaults</button>
</div>

<style>
  .touch { padding: 6px 16px; }
  .touch p { margin: 10px 0; line-height: 1.4; }
  .action { align-items: center; padding: 12px 16px; }
  .keys { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .key {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 28px;
    min-width: 0;
    padding: 0 8px;
    border-radius: 8px;
    background: var(--card-2);
    font-size: 13px;
    font-family: ui-monospace, Menlo, monospace;
  }
  .capturing { background: var(--accent); color: var(--on-accent); }
  .link { color: var(--accent); margin: 16px 4px; font-size: 16px; }
</style>
