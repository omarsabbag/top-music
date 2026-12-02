<script lang="ts">
  import { navigate, router } from './lib/router.svelte'
  import { SAMPLE_SONG_BODY } from './lib/sample/songs'
  import { DEFAULT_ACCENT, DEFAULT_PROFILE, type DisplaySettings } from './lib/settings/types'
  import Live from './screens/Live.svelte'

  // Prototype wiring (Task 6): sample song only, settings kept in memory.
  let sampleSettings = $state<DisplaySettings>({ ...DEFAULT_PROFILE })
</script>

{#if router.route.name === 'live'}
  <Live
    body={SAMPLE_SONG_BODY}
    settings={sampleSettings}
    accent={DEFAULT_ACCENT}
    title="After the glow"
    hasPrev={false}
    hasNext={false}
    onPrev={() => {}}
    onNext={() => {}}
    onBack={() => navigate({ name: 'library' })}
    onOpenSettings={() => {}}
    onFontSize={(pt) => (sampleSettings = { ...sampleSettings, fontSize: pt })}
  />
{:else}
  <main class="placeholder">
    <h1>Top Music</h1>
    <button class="primary" onclick={() => navigate({ name: 'live', songId: 'sample', from: 'all' })}>
      Open sample song
    </button>
    <label class="dimtest">
      Brightness test: {sampleSettings.brightness}%
      <input
        type="range"
        min="10"
        max="100"
        value={sampleSettings.brightness}
        oninput={(e) => (sampleSettings = { ...sampleSettings, brightness: Number(e.currentTarget.value) })}
      />
    </label>
  </main>
{/if}

<style>
  .placeholder {
    padding: calc(var(--safe-top) + 24px) 24px;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  h1 {
    color: var(--accent);
    font-size: 15px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin: 0;
  }
  .primary {
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 600;
    font-size: 17px;
    border-radius: 999px;
    padding: 14px 24px;
  }
  .dimtest {
    display: flex;
    flex-direction: column;
    gap: 8px;
    color: var(--text-2);
  }
</style>
