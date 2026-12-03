<script lang="ts">
  import { FONT_STACKS } from '../lib/settings/fonts'
  import type { DisplaySettings } from '../lib/settings/types'
  let { settings, accent }: { settings: DisplaySettings; accent: string } = $props()
</script>

<div class="preview" style:background={settings.backgroundColor} style:font-family={FONT_STACKS[settings.fontFamily]}>
  <div class="label" style:color={accent}>CHORUS</div>
  {#if settings.showChords}
    <div class="chords" style:color={settings.chordColor} style:font-size="{Math.round(settings.fontSize * 0.62)}px"><span>G</span><span>D</span></div>
  {/if}
  <div class="text" style:color={settings.textColor} style:font-size="{settings.fontSize}px">Stay until the morning</div>
  <div class="dim" style:opacity={(100 - settings.brightness) / 100}></div>
</div>

<style>
  .preview {
    position: relative;
    overflow: hidden;
    border-radius: var(--radius);
    padding: 14px 18px 16px;
    border: 1px solid var(--line);
  }
  .label { font-size: 12px; font-weight: 700; letter-spacing: 0.04em; font-family: Inter, sans-serif; }
  .chords { display: flex; gap: 6.5em; font-weight: 600; margin-top: 6px; font-family: Inter, sans-serif; }
  .text { line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dim { position: absolute; inset: 0; background: #000; pointer-events: none; }
</style>
