<script lang="ts">
  import { onMount } from 'svelte'
  let rows = $state<[string, string][]>([])
  let probe: HTMLDivElement
  const read = () => {
    const cs = getComputedStyle(probe)
    rows = [
      ['standalone', String(matchMedia('(display-mode: standalone)').matches)],
      ['screen', `${screen.width} × ${screen.height}`],
      ['window.inner', `${innerWidth} × ${innerHeight}`],
      ['visualViewport', `${Math.round(visualViewport?.width ?? 0)} × ${Math.round(visualViewport?.height ?? 0)}`],
      ['documentElement.client', `${document.documentElement.clientWidth} × ${document.documentElement.clientHeight}`],
      ['safe top / bottom', `${cs.paddingTop} / ${cs.paddingBottom}`],
      ['html height', `${document.documentElement.getBoundingClientRect().height}`],
      ['status bar meta', document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]')?.getAttribute('content') ?? '-'],
      ['safe left / right', `${cs.paddingLeft} / ${cs.paddingRight}`],
      ['devicePixelRatio', String(devicePixelRatio)],
      ['userAgent', navigator.userAgent],
    ]
  }
  onMount(() => {
    read()
    addEventListener('resize', read)
    return () => removeEventListener('resize', read)
  })
</script>

<div class="probe" bind:this={probe}></div>
<main>
  <h1>Display diagnostics</h1>
  <dl>
    {#each rows as [k, v] (k)}
      <dt>{k}</dt>
      <dd>{v}</dd>
    {/each}
  </dl>
  <a href="#/">Back</a>
</main>
<div class="edge top">top edge</div>
<div class="ruler" aria-hidden="true">
  {#each Array.from({ length: 16 }, (_, i) => i * 10) as y (y)}
    <div class="tick" style:top="{y}px"><span>{y}</span></div>
  {/each}
</div>
<div class="edge bottom">bottom edge</div>

<style>
  .probe {
    position: fixed;
    visibility: hidden;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
  }
  main { padding: calc(var(--safe-top) + 120px) 20px 40px; font-size: 14px; }
  .ruler { position: fixed; top: 0; left: 0; right: 0; height: 160px; pointer-events: none; }
  .tick { position: absolute; left: 0; right: 0; border-top: 1px solid #fff; }
  .tick span { position: absolute; left: 50%; font-size: 9px; line-height: 1; background: #000; padding: 0 2px; }
  h1 { font-size: 18px; color: var(--accent); }
  dt { color: var(--text-2); margin-top: 8px; }
  dd { margin: 0; word-break: break-all; }
  a { color: var(--accent); display: inline-block; margin-top: 24px; }
  .edge { position: fixed; left: 0; right: 0; height: 20px; background: #ff8a00; color: #000; font-size: 12px; text-align: center; }
  .edge.top { top: 0; }
  .edge.bottom { bottom: 0; }
</style>
