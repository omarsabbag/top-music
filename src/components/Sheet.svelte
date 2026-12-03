<script lang="ts">
  import type { Snippet } from 'svelte'
  let { open, onClose, children }: { open: boolean; onClose: () => void; children: Snippet } = $props()
</script>

{#if open}
  <div class="backdrop" onclick={onClose} role="presentation"></div>
  <div class="sheet" role="dialog" aria-modal="true">
    {@render children()}
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.55);
    z-index: 40;
  }
  .sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 41;
    background: var(--card);
    border-radius: 20px 20px 0 0;
    padding: 12px 12px calc(12px + var(--safe-bottom));
    max-width: 640px;
    margin: 0 auto;
  }
</style>
