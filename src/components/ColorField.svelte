<script lang="ts">
  let { value, presets, onChange, label }: { value: string; presets: string[]; onChange: (c: string) => void; label: string } = $props()
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
  const custom = $derived(!presets.some((p) => same(p, value)))
</script>

<div class="colors" role="radiogroup" aria-label={label}>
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
  <label class="dot custom" class:on={custom} style:background={custom ? value : undefined} aria-label="Custom colour">
    <input type="color" {value} oninput={(e) => onChange(e.currentTarget.value.toUpperCase())} />
    {#if !custom}<span>+</span>{/if}
  </label>
</div>

<style>
  .colors { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
  .dot {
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
</style>
