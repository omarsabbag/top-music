<script lang="ts">
  import type { Chunk, ParsedSong } from '../lib/chordpro/types'
  import type { SectionState } from '../lib/scroll/sections'
  import { FONT_STACKS } from '../lib/settings/fonts'
  import type { DisplaySettings } from '../lib/settings/types'

  let {
    song,
    settings,
    accent,
    states = [],
    pad = 24,
  }: { song: ParsedSong; settings: DisplaySettings; accent: string; states?: SectionState[]; pad?: number } = $props()

  /** Splits a chunk so the chord sits on the first word and the rest can wrap freely. */
  function split(chunk: Chunk): { head: string; tail: string } {
    if (chunk.chord === null) return { head: '', tail: chunk.text }
    const m = /^(\S*)([\s\S]*)$/.exec(chunk.text)!
    return { head: m[1] || ' ', tail: m[2] }
  }

  const hasChords = (chunks: Chunk[]) => settings.showChords && chunks.some((c) => c.chord !== null)
</script>

<div
  class="lyrics"
  style:--lyric-size="{settings.fontSize}px"
  style:--lyric-lh={(settings.lineHeight ?? 125) / 100}
  style:--lyric-color={settings.textColor}
  style:--chord-color={settings.chordColor}
  style:--accent={accent}
  style:--pad="{pad}px"
  style:font-family={FONT_STACKS[settings.fontFamily]}
>
  {#each song.sections as section, i (i)}
    <section data-section class="section {states[i] ?? 'future'}" class:labeled={section.label !== null}>
      {#if section.label}
        <div class="label" class:chorus={section.kind === 'chorus'}>{section.label}</div>
      {/if}
      {#each section.lines as line, j (j)}
        {#if line.kind === 'lyrics'}
          <p class="line" class:with-chords={hasChords(line.chunks)}>
            {#each line.chunks as chunk, k (k)}
              {@const parts = split(chunk)}
              {#if chunk.chord !== null && settings.showChords}
                <span class="anchor"><span class="chord">{chunk.chord}</span>{parts.head}</span>{parts.tail}
              {:else}
                {parts.head}{parts.tail}
              {/if}
            {/each}
          </p>
        {:else if line.kind === 'comment'}
          <div class="note"><span class="note-label">NOTE</span>{line.text}</div>
        {:else if line.kind === 'pause'}
          <div class="pause" data-pause><span class="pause-label">PAUSE</span>{#if line.text}<span class="pause-text">{line.text}</span>{/if}</div>
        {:else if line.kind === 'start'}
          <div class="start" data-start aria-label="Start here"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2 L14 8 L2 14 L5 8 Z" /></svg></div>
        {:else}
          <div class="empty"></div>
        {/if}
      {/each}
    </section>
  {/each}
</div>

<style>
  .lyrics {
    color: var(--lyric-color);
    font-size: var(--lyric-size);
    line-height: var(--lyric-lh, 1.25);
    padding: 0 var(--pad);
    max-width: 820px;
    margin: 0 auto;
  }
  .section {
    margin: 0 calc(-1 * var(--pad));
    padding: 0.35em var(--pad);
    transition: opacity 0.4s, box-shadow 0.4s;
  }
  .section.labeled { margin-top: 0.9em; }
  .section:first-child { margin-top: 0; padding-top: 2px; }
  .section:first-child > :first-child { margin-top: 0; }
  .section.past { opacity: 0.6; }
  .section.current.labeled { box-shadow: inset 4px 0 0 var(--accent); }
  .label {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #8e8e93;
    font-family: Inter, -apple-system, sans-serif;
    margin-bottom: 0.4em;
  }
  .label.chorus { color: var(--accent); }
  .line {
    margin: 0 0 0.3em;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .line.with-chords { padding-top: 0.15em; }
  .anchor {
    display: inline-flex;
    flex-direction: column;
    vertical-align: bottom;
    white-space: pre;
  }
  .chord {
    color: var(--chord-color);
    font-size: 0.62em;
    font-weight: 600;
    line-height: 1.2;
    padding-right: 0.35em;
    font-family: Inter, -apple-system, sans-serif;
  }
  .note {
    font-family: Inter, -apple-system, sans-serif;
    font-size: max(15px, 0.55em);
    line-height: 1.35;
    margin: 0.5em 0;
    padding: 12px 16px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--lyric-color) 9%, transparent);
  }
  .note-label {
    display: block;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: var(--accent);
    margin-bottom: 2px;
  }
  .pause {
    font-family: Inter, -apple-system, sans-serif;
    font-size: max(15px, 0.55em);
    line-height: 1.35;
    margin: 0.5em 0;
    padding: 10px 16px;
    border-radius: 12px;
    border: 2px solid #ff3b30;
    background: color-mix(in srgb, #ff3b30 16%, transparent);
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  .pause-label {
    color: #ff3b30;
    font-weight: 800;
    letter-spacing: 0.08em;
  }
  .start {
    position: relative;
    height: 0;
  }
  .start svg {
    position: absolute;
    left: calc(-1 * var(--pad) + 1px);
    top: calc(0.625em - min(9px, (var(--pad) - 2px) / 2));
    width: min(18px, calc(var(--pad) - 2px));
    height: min(18px, calc(var(--pad) - 2px));
    fill: var(--start-arrow, #ff8a00);
  }
  .empty { height: 0.6em; }
</style>
