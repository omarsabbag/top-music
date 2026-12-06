<script lang="ts" module>
  export type IconName =
    | 'back' | 'sliders' | 'fullscreen' | 'exitFullscreen' | 'prev' | 'next' | 'minus' | 'plus'
    | 'pause' | 'play' | 'search' | 'star' | 'starFilled' | 'chevron' | 'edit' | 'list' | 'layers'
    | 'sync' | 'pedal' | 'trash' | 'grip' | 'close' | 'up' | 'down' | 'check' | 'file' | 'share' | 'copy'
</script>

<script lang="ts">
  let { name, size = 28 }: { name: IconName; size?: number } = $props()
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
  {:else if name === 'search'}
    <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
  {:else if name === 'star'}
    <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
  {:else if name === 'starFilled'}
    <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="currentColor" />
  {:else if name === 'chevron'}
    <path d="m9 5 7 7-7 7" />
  {:else if name === 'edit'}
    <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />
  {:else if name === 'list'}
    <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" stroke-width="2" />
  {:else if name === 'layers'}
    <path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5" />
  {:else if name === 'sync'}
    <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" />
  {:else if name === 'pedal'}
    <path d="M8 4h8l3 14H5zM5 18h14v2H5zM9 12h6" />
  {:else if name === 'trash'}
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  {:else if name === 'grip'}
    <path d="M5 9h14M5 15h14" />
  {:else if name === 'copy'}
    <rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h8" />
  {:else if name === 'close'}
    <path d="M6 6l12 12M18 6 6 18" />
  {:else if name === 'up'}
    <path d="m6 15 6-6 6 6" />
  {:else if name === 'down'}
    <path d="m6 9 6 6 6-6" />
  {:else if name === 'check'}
    <path d="m5 12 5 5 9-10" />
  {:else if name === 'file'}
    <path d="M6 3h8l4 4v14H6zM14 3v4h4" />
  {:else if name === 'share'}
    <path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8" />
  {/if}
</svg>
