<script lang="ts">
  type Name = 'back' | 'sliders' | 'fullscreen' | 'exitFullscreen' | 'prev' | 'next' | 'minus' | 'plus' | 'pause' | 'play'
  let { name, size = 28 }: { name: Name; size?: number } = $props()
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if name === 'back'}
    <path d="M15 4 7 12l8 8" />
  {:else if name === 'sliders'}
    <path d="M3 8h18M3 16h18M9 5v6M15 13v6" />
  {:else if name === 'fullscreen'}
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  {:else if name === 'exitFullscreen'}
    <path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" />
  {:else if name === 'prev'}
    <path d="M5 4v16M19 5 8 12l11 7z" />
  {:else if name === 'next'}
    <path d="M19 4v16M5 5l11 7-11 7z" />
  {:else if name === 'minus'}
    <path d="M5 12h14" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'pause'}
    <path d="M8 5v14M16 5v14" stroke-width="2.4" />
  {:else if name === 'play'}
    <path d="M7 4.5v15L19.5 12z" />
  {/if}
</svg>
