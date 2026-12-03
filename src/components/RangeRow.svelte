<script lang="ts">
  let { label, value, min, max, unit, hint, onChange }: { label: string; value: number; min: number; max: number; unit: string; hint?: string; onChange: (v: number) => void } = $props()
</script>

<div class="range-row">
  <div class="head"><span>{label}</span><span class="val">{value > 0 && min < 0 ? '+' : ''}{value}{unit}</span></div>
  <input type="range" {min} {max} {value} oninput={(e) => onChange(Number(e.currentTarget.value))} style:--pct="{((value - min) / (max - min)) * 100}%" />
  {#if hint}<div class="hint">{hint}</div>{/if}
</div>

<style>
  .range-row { padding: 14px 16px; }
  .head { display: flex; justify-content: space-between; font-size: 17px; margin-bottom: 10px; }
  .val { font-variant-numeric: tabular-nums; }
  .hint { color: var(--text-2); font-size: 13px; margin-top: 8px; }
  input[type='range'] {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 4px;
    border-radius: 2px;
    background: linear-gradient(to right, var(--accent) var(--pct), var(--card-2) var(--pct));
    outline: none;
  }
  input[type='range']::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  }
</style>
