<script lang="ts">
  import { FIELD_LABELS } from '../lib/settings/labels'
  import { BACKGROUND_COLORS, CHORD_COLORS, TEXT_COLORS } from '../lib/settings/palettes'
  import {
    BRIGHTNESS_MAX, BRIGHTNESS_MIN, FONT_FAMILIES, LINE_HEIGHT_MAX, LINE_HEIGHT_MIN, FONT_SIZE_MAX, FONT_SIZE_MIN, SPEED_ADJUST_MAX, SPEED_ADJUST_MIN,
    type DisplaySettings,
  } from '../lib/settings/types'
  import ColorField from './ColorField.svelte'
  import RangeRow from './RangeRow.svelte'
  import Stepper from './Stepper.svelte'
  import Toggle from './Toggle.svelte'

  type Field = keyof DisplaySettings
  let { field, value, onChange }: { field: Field; value: DisplaySettings[Field]; onChange: (v: DisplaySettings[Field]) => void } = $props()

</script>

{#if field === 'fontFamily'}
  <div class="line">
    <span>Font</span>
    <select value={value as string} onchange={(e) => onChange(e.currentTarget.value as DisplaySettings['fontFamily'])}>
      {#each FONT_FAMILIES as f (f)}<option value={f}>{f}</option>{/each}
    </select>
  </div>
{:else if field === 'fontSize'}
  <div class="line">
    <span>Font size</span>
    <Stepper value={value as number} min={FONT_SIZE_MIN} max={FONT_SIZE_MAX} onChange={(v) => onChange(v)} />
  </div>
{:else if field === 'lineHeight'}
  <div class="line">
    <span>Line spacing</span>
    <Stepper value={(value as number) ?? 125} min={LINE_HEIGHT_MIN} max={LINE_HEIGHT_MAX} step={5} suffix="%" onChange={(v) => onChange(v)} />
  </div>
{:else if field === 'textColor' || field === 'backgroundColor' || field === 'chordColor' || field === 'markerColor'}
  <div class="stack">
    <span>{FIELD_LABELS[field]}</span>
    <ColorField
      label={FIELD_LABELS[field]}
      value={value as string}
      presets={field === 'textColor' ? TEXT_COLORS : field === 'backgroundColor' ? BACKGROUND_COLORS : CHORD_COLORS /* marker: same choices as chords */}
      onChange={(c) => onChange(c)}
    />
  </div>
{:else if field === 'showChords' || field === 'showMarker' || field === 'showLine'}
  <div class="line">
    <span>{FIELD_LABELS[field]}</span>
    <Toggle label={FIELD_LABELS[field]} checked={value as boolean} onChange={(v) => onChange(v)} />
  </div>
{:else if field === 'brightness'}
  <RangeRow
    label="App brightness"
    value={value as number}
    min={BRIGHTNESS_MIN}
    max={BRIGHTNESS_MAX}
    unit="%"
    hint="Extra dimming, without changing device brightness."
    onChange={(v) => onChange(v)}
  />
{:else if field === 'speedAdjust'}
  <RangeRow
    label="Fine-tune speed"
    value={value as number}
    min={SPEED_ADJUST_MIN}
    max={SPEED_ADJUST_MAX}
    unit="%"
    hint="Faster or slower than the scroll time."
    onChange={(v) => onChange(v)}
  />
{/if}

<style>
  .line { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 60px; padding: 8px 16px; font-size: 17px; }
  .stack { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; font-size: 17px; }
  select {
    background: var(--card-2);
    border: 0;
    border-radius: 10px;
    padding: 8px 12px;
    font-size: 16px;
    max-width: 60%;
  }
</style>
