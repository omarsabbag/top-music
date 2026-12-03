<script lang="ts">
  let { value, presets, onChange, label }: { value: string; presets: string[]; onChange: (c: string) => void; label: string } = $props()
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
  const custom = $derived(!presets.some((p) => same(p, value)))

  // Show a subtle arrow while more colours are hidden to the right.
  let scroller: HTMLDivElement
  let more = $state(false)
  function check() {
    if (scroller) more = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 4
  }
  $effect(() => {
    check()
    const ro = new ResizeObserver(check)
    ro.observe(scroller)
    return () => ro.disconnect()
  })
</script>

<div class="wrap">
  <div class="colors" role="radiogroup" aria-label={label} bind:this={scroller} onscroll={check}>
    <label class="dot custom" class:on={custom} style:background={custom ? value : undefined} aria-label="Custom colour">
      <input type="color" {value} oninput={(e) => onChange(e.currentTarget.value.toUpperCase())} />
      {#if !custom}<span>+</span>{/if}
    </label>
    {#each presets as c (c)}
      <button
        class="dot"
        class:on={same(c, value)}
        style:background={c}
        onclick={() => onChange(c)}
        role="radio"
        aria-checked={same(c, value)}
        aria-label={c}
      ></button>
    {/each}
  </div>
  {#if more}<span class="more" aria-hidden="true">›</span>{/if}
</div>

<style>
  .wrap { position: relative; }
  .colors {
    display: flex;
    gap: 10px;
    flex-wrap: nowrap;
    align-items: center;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 5px 24px 5px 5px;
    margin: -5px;
  }
  .colors::-webkit-scrollbar { display: none; }
  .dot {
    flex: none;
    width: 34px;
    height: 34px;
    min-width: 34px;
    min-height: 34px;
    border-radius: 50%;
    border: 1px solid #3a3b40;
    position: relative;
    display: grid;
    place-items: center;
    cursor: pointer;
  }
  .dot.on { outline: 2px solid var(--accent); outline-offset: 3px; }
  .custom {
    background: conic-gradient(#ff5c5c, #ffd60a, #d4f55a, #4fc3f7, #b388ff, #ff5c5c);
    color: #000;
    font-weight: 700;
  }
  .custom input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; }
  .more {
    position: absolute;
    right: -6px;
    top: 50%;
    transform: translateY(-50%);
    width: 28px;
    height: 44px;
    display: grid;
    place-items: center;
    pointer-events: none;
    color: var(--text-2);
    font-size: 22px;
    background: linear-gradient(to right, transparent, var(--card) 60%);
  }
</style>
