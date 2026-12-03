<script lang="ts">
  import { useRegisterSW } from 'virtual:pwa-register/svelte'

  // Hidden on the show screen so it never covers the lyrics; it shows again on the next screen.
  let { hidden = false }: { hidden?: boolean } = $props()

  // Checks for a new version on launch and every hour; never reloads by itself (could interrupt a show).
  const { needRefresh, updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000)
    },
  })
</script>

{#if $needRefresh && !hidden}
  <button class="update" onclick={() => updateServiceWorker(true)}>
    Update available — tap to reload
  </button>
{/if}

<style>
  .update {
    position: fixed;
    left: 50%;
    top: calc(var(--safe-top) + 8px);
    transform: translateX(-50%);
    z-index: 60;
    padding: 10px 16px;
    border-radius: 999px;
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 600;
    font-size: 14px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
    white-space: nowrap;
  }
</style>
