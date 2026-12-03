<script lang="ts">
  import Icon from './Icon.svelte'
  let { value, min, max, step = 1, onChange, suffix = '' }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; suffix?: string } = $props()
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)))
</script>

<div class="stepper">
  <button onclick={() => set(value - step)} disabled={value <= min} aria-label="Decrease"><Icon name="minus" size={22} /></button>
  <span>{value}{suffix}</span>
  <button onclick={() => set(value + step)} disabled={value >= max} aria-label="Increase"><Icon name="plus" size={22} /></button>
</div>

<style>
  .stepper { display: inline-flex; align-items: center; background: var(--card-2); border-radius: 12px; }
  span { min-width: 48px; text-align: center; font-size: 17px; font-variant-numeric: tabular-nums; }
  button { display: grid; place-items: center; }
  button:disabled { opacity: 0.3; }
</style>
