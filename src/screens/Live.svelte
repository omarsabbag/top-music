<script lang="ts">
  import { onMount } from 'svelte'
  import Icon from '../components/Icon.svelte'
  import LyricsView from '../components/LyricsView.svelte'
  import { parseSong } from '../lib/chordpro/parse'
  import { acquireWakeLock } from '../lib/device/wakelock'
  import { classifyGesture } from '../lib/input/gesture'
  import { actionForKey, DEFAULT_KEYMAP, type KeyMap } from '../lib/input/keys'
  import { ScrollEngine } from '../lib/scroll/engine'
  import { scrollGeometry } from '../lib/scroll/geometry'
  import type { Skin } from '../lib/settings/types'
  import { sectionStates, type SectionState } from '../lib/scroll/sections'
  import { effectiveScrollSeconds } from '../lib/settings/resolve'
  import { FONT_SIZE_MAX, FONT_SIZE_MIN, type DisplaySettings } from '../lib/settings/types'
  import { session } from '../lib/state.svelte'

  let {
    body,
    settings,
    accent,
    title,
    keyMap = DEFAULT_KEYMAP,
    hasPrev,
    hasNext,
    onPrev,
    onNext,
    onBack,
    onOpenSettings,
    onEdit,
    skins = [],
    activeSkinId = null,
    onSelectSkin,
    onFontSize,
    startAt = 0,
    onLeave,
    position = null,
  }: {
    body: string
    settings: DisplaySettings
    accent: string
    title: string
    keyMap?: KeyMap
    hasPrev: boolean
    hasNext: boolean
    onPrev: () => void
    onNext: () => void
    onBack: () => void
    onOpenSettings: (progress: number) => void
    onEdit: (progress: number) => void
    skins?: Skin[]
    activeSkinId?: string | null
    onSelectSkin: (id: string | null) => void
    onFontSize: (pt: number) => void
    /** Progress fraction to resume at (0 = the {start} marker). */
    startAt?: number
    /** Called when the show screen closes, with how far the lyrics had scrolled (0–1). */
    onLeave?: (progress: number) => void
    /** Place in the setlist: song number and how many songs are left. */
    position?: { index: number; remaining: number } | null
  } = $props()

  const song = $derived(parseSong(body))
  const engine = new ScrollEngine()

  let playing = $state(false)
  let ended = $state(false)
  let atStart = $state(true)
  let fits = $state(false)
  let fullscreen = $state(false)
  let flash = $state<'pause' | 'play' | null>(null)
  let states = $state<SectionState[]>([])
  let wakeHint = $state(false)

  let viewport: HTMLDivElement
  let content: HTMLDivElement
  let progressFill: HTMLDivElement

  let resumed = false
  let startY = 0
  let viewportH = 0
  let skinMenu = $state(false)
  let sectionTops: number[] = []

  function sync() {
    playing = engine.playing
    ended = !engine.playing && engine.distance > 0 && engine.offset >= engine.distance
    atStart = engine.offset === 0
    fits = engine.distance === 0
  }
  engine.onChange = sync

  $effect(() => {
    engine.setTiming(effectiveScrollSeconds(song.meta), settings.speedAdjust)
  })

  function measure() {
    if (!viewport || !content) return
    const base = content.getBoundingClientRect().top
    viewportH = viewport.clientHeight
    sectionTops = [...content.querySelectorAll<HTMLElement>('[data-section]')].map(
      (el) => el.getBoundingClientRect().top - base,
    )
    // End where the last lyric or note ends (ignores trailing blank lines and padding).
    const visible = content.querySelectorAll<HTMLElement>('.line, .note, .pause')
    const lastBottom = visible.length ? visible[visible.length - 1].getBoundingClientRect().bottom - base + 4 : content.scrollHeight
    // The song always opens at its top; the {start} arrow is only a visual cue.
    const g = scrollGeometry(lastBottom, viewport.clientHeight, 0)
    startY = g.startY
    engine.setDistance(g.distance)
    // {pause}: scrolling stops when the middle of the PAUSE box reaches the upper third of the screen.
    engine.setStops(
      [...content.querySelectorAll<HTMLElement>('[data-pause]')]
        .map((el) => {
          const r = el.getBoundingClientRect()
          return r.top - base + r.height / 2 + startY - viewportH / 3
        })
        .filter((o) => o > 0),
    )
    if (!resumed && engine.distance > 0) {
      resumed = true
      // svelte-ignore state_referenced_locally
      if (startAt > 0) engine.seek(startAt)
    }
    sync()
    render()
  }

  function render() {
    if (!content) return
    const y = startY - engine.offset
    content.style.transform = `translate3d(0, ${y}px, 0)`
    progressFill.style.transform = `scaleX(${engine.distance > 0 ? engine.progress : 0})`
    // A section becomes "current" (accent bar) once it reaches the upper third of the screen.
    const next = sectionStates(sectionTops, -startY + engine.offset + viewportH / 3)
    if (next.join() !== states.join()) states = next
  }

  function toTop() {
    engine.seek(0)
    sync()
    render()
  }

  function toggle() {
    const was = engine.playing
    engine.toggle()
    if (engine.playing !== was) showFlash(engine.playing ? 'play' : 'pause')
  }

  let flashTimer: ReturnType<typeof setTimeout> | undefined
  function showFlash(kind: 'pause' | 'play') {
    flash = kind
    clearTimeout(flashTimer)
    flashTimer = setTimeout(() => (flash = null), 900)
  }

  // Pointer: tap toggles, drag moves the text (auto-scroll keeps running).
  let pointer: { id: number; x: number; y: number; lastY: number; t: number; dragging: boolean } | null = null

  function onPointerDown(e: PointerEvent) {
    // Controls handle their own taps; never capture them as lyric gestures.
    if (pointer || (e.target as HTMLElement).closest('button')) return
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, lastY: e.clientY, t: performance.now(), dragging: false }
    viewport.setPointerCapture(e.pointerId)
  }
  function onPointerMove(e: PointerEvent) {
    if (!pointer || e.pointerId !== pointer.id) return
    if (!pointer.dragging) {
      pointer.dragging =
        classifyGesture(e.clientX - pointer.x, e.clientY - pointer.y, performance.now() - pointer.t) === 'drag' &&
        Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 0
    }
    if (pointer.dragging) {
      engine.dragBy(pointer.lastY - e.clientY)
      pointer.lastY = e.clientY
      sync()
      render()
    }
  }
  function onPointerUp(e: PointerEvent) {
    if (!pointer || e.pointerId !== pointer.id) return
    const tap =
      !pointer.dragging &&
      classifyGesture(e.clientX - pointer.x, e.clientY - pointer.y, performance.now() - pointer.t) === 'tap'
    pointer = null
    if (tap) toggle()
  }
  function onPointerCancel() {
    pointer = null
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    const target = e.target as HTMLElement | null
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return
    const action = actionForKey(keyMap, e.key)
    if (!action) return
    e.preventDefault()
    session.pedalSeen = true
    const nudge = settings.fontSize * 2
    switch (action) {
      case 'playPause':
        toggle()
        break
      case 'next':
        if (hasNext) onNext()
        break
      case 'prev':
        if (hasPrev) onPrev()
        break
      case 'nudgeBack':
        engine.dragBy(-nudge)
        sync()
        render()
        break
      case 'nudgeForward':
        engine.dragBy(nudge)
        sync()
        render()
        break
    }
  }

  function setSize(delta: number) {
    const next = Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, settings.fontSize + delta))
    if (next !== settings.fontSize) onFontSize(next)
  }

  onMount(() => {
    // svelte-ignore state_referenced_locally
    const leave = onLeave // the song this screen was opened for
    let raf = 0
    const loop = () => {
      if (engine.playing) {
        engine.tick()
        render()
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const ro = new ResizeObserver(() => measure())
    ro.observe(viewport)
    ro.observe(content)
    measure()
    // Web fonts can change line heights after first paint.
    void document.fonts?.ready.then(() => measure())

    let release = () => {}
    void acquireWakeLock().then((lock) => {
      release = lock.release
      if (!lock.supported && !session.wakeHintShown) {
        session.wakeHintShown = true
        wakeHint = true
      }
    })

    return () => {
      leave?.(engine.distance > 0 ? engine.progress : 0)
      cancelAnimationFrame(raf)
      ro.disconnect()
      release()
      clearTimeout(flashTimer)
    }
  })

  const locked = $derived(playing)
  const brightnessOpacity = $derived((100 - settings.brightness) / 100)
</script>

<svelte:window onkeydown={onKeyDown} />

<div class="live" style:background={settings.backgroundColor} style:--accent={accent}>
  {#if !fullscreen}
    <header class="bar top" class:locked>
      <button class="icon" onclick={onBack} disabled={locked} aria-label="Back"><Icon name="back" /></button>
      <button class="title" onclick={toTop} disabled={locked} aria-label="Back to the top of the song"><h1>{title}</h1></button>
      <button class="icon" onclick={() => onEdit(engine.progress)} disabled={locked} aria-label="Edit song"><Icon name="edit" /></button>
      <button class="icon" class:on={activeSkinId !== null} onclick={() => (skinMenu = !skinMenu)} disabled={locked} aria-label="Skin" aria-expanded={skinMenu}><Icon name="layers" /></button>
      <button class="icon pedal" onclick={() => (fullscreen = true)} disabled={locked} aria-label="Fullscreen">
        <Icon name="fullscreen" />
        <span class="dot" class:on={session.pedalSeen} title={session.pedalSeen ? 'Pedal active' : 'Press pedal to check'}></span>
      </button>
    </header>
  {/if}

  <div
    class="viewport"
    bind:this={viewport}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerCancel}
    role="presentation"
  >
    <!-- Reading marker: fixed in the vertical middle of the lyrics area. -->
    {#if settings.showLine}<div class="reading-line" style:border-color={settings.markerColor} aria-hidden="true"></div>{/if}
    {#if settings.showMarker}
      <svg class="reading-marker" viewBox="0 0 12 16" style:fill={settings.markerColor} aria-hidden="true"><path d="M12 0 L0 8 L12 16 Z" /></svg>
    {/if}
    <div class="content" bind:this={content}>
      <LyricsView {song} {settings} {accent} {states} pad={14} />
    </div>

    {#if flash}
      <div class="flash" aria-hidden="true"><Icon name={flash} size={64} /></div>
    {/if}
    {#if !playing}
      <div class="status">{ended ? 'END' : fits ? 'FITS ON SCREEN' : atStart ? 'TAP TO PLAY' : 'PAUSED'}</div>
    {/if}
  </div>

  {#if skinMenu && !fullscreen && !locked}
    <div class="menu-backdrop" onclick={() => (skinMenu = false)} role="presentation"></div>
    <div class="skin-menu" role="menu">
      <div class="menu-title">Skin</div>
      {#each [{ id: null, name: 'None' }, ...skins] as s (s.id ?? 'none')}
        <button role="menuitemradio" aria-checked={activeSkinId === s.id} class:on={activeSkinId === s.id} onclick={() => { skinMenu = false; onSelectSkin(s.id) }}>
          <span class="grow">{s.name || 'Untitled skin'}</span>
          {#if activeSkinId === s.id}<Icon name="check" size={18} />{/if}
        </button>
      {/each}
    </div>
  {/if}

  {#if fullscreen}
    <button class="icon exit" class:locked onclick={() => (fullscreen = false)} disabled={locked} aria-label="Exit fullscreen">
      <Icon name="exitFullscreen" />
    </button>
  {/if}

  <div class="progress" class:fullscreen aria-hidden="true"><div class="fill" bind:this={progressFill}></div></div>

  {#if !fullscreen}
    <footer class="bar bottom" class:locked>
      <button class="icon" onclick={onPrev} disabled={locked || !hasPrev} aria-label="Previous song"><Icon name="prev" /></button>
      {#if position}<span class="count" aria-label="Song {position.index}">{position.index}</span>{/if}
      <div class="stepper">
        <button class="icon" onclick={() => setSize(-1)} disabled={locked} aria-label="Smaller text"><Icon name="minus" size={24} /></button>
        <span>{settings.fontSize} pt</span>
        <button class="icon" onclick={() => setSize(1)} disabled={locked} aria-label="Larger text"><Icon name="plus" size={24} /></button>
      </div>
      {#if position}<span class="count" aria-label="{position.remaining} songs left">{position.remaining}</span>{/if}
      <button class="icon" onclick={onNext} disabled={locked || !hasNext} aria-label="Next song"><Icon name="next" /></button>
    </footer>
  {/if}

  {#if brightnessOpacity > 0}
    <div class="dim" style:opacity={brightnessOpacity}></div>
  {/if}

  {#if wakeHint}
    <button class="hint" onclick={() => (wakeHint = false)}>
      This device may let the screen sleep. Set Settings › Display › Auto-Lock to “Never” for shows. (Tap to close)
    </button>
  {/if}
</div>

<style>
  .live {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  @media (display-mode: standalone) {
    .live {
      bottom: auto;
      height: min(100lvh, calc(100% + env(safe-area-inset-top, 0px)));
    }
  }
  .bar {
    flex: none;
    display: flex;
    align-items: center;
    gap: 4px;
    background: var(--bg);
    color: var(--text);
    padding-left: calc(8px + var(--safe-left));
    padding-right: calc(8px + var(--safe-right));
    z-index: 2;
  }
  .bar.top {
    padding-top: var(--safe-top);
    border-bottom: 1px solid var(--line);
  }
  .bar.bottom {
    padding-bottom: max(6px, calc(var(--safe-bottom) - 14px));
    justify-content: space-between;
  }
  .bar.locked button,
  .exit.locked {
    opacity: 0.4;
  }
  .bar.locked .title { opacity: 1; }
  .title {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    text-align: left;
  }
  h1 {
    flex: 1;
    margin: 0 4px;
    font-size: 20px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .icon.on { color: var(--accent); }
  .menu-backdrop { position: absolute; inset: 0; z-index: 4; }
  .skin-menu {
    position: absolute;
    top: calc(var(--safe-top) + 52px);
    right: calc(8px + var(--safe-right));
    z-index: 5;
    min-width: 220px;
    max-width: calc(100% - 16px);
    max-height: 60%;
    overflow-y: auto;
    padding: 6px;
    border-radius: 14px;
    background: var(--card-2);
    color: var(--text);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
  }
  .skin-menu button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 44px;
    padding: 0 12px;
    border-radius: 10px;
    text-align: left;
    font-size: 16px;
  }
  .skin-menu button.on { color: var(--accent); }
  .skin-menu .grow { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .menu-title { padding: 6px 12px 4px; font-size: 12px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-2); }
  .pedal .dot {
    position: absolute;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #555;
  }
  .pedal .dot.on {
    background: var(--accent);
  }
  .viewport {
    position: relative;
    flex: 1;
    overflow: hidden;
    touch-action: none;
  }
  /* Fixed in the vertical middle of the lyrics area. */
  .reading-line {
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    border-top: 1.5px dashed;
    opacity: 0.85;
    z-index: 0;
    pointer-events: none;
  }
  .reading-marker {
    position: absolute;
    right: calc(3px + var(--safe-right));
    top: 50%;
    width: 11px;
    height: 15px;
    transform: translateY(-50%);
    z-index: 2;
    pointer-events: none;
  }
  .content {
    z-index: 1;
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    padding-left: var(--safe-left);
    padding-right: var(--safe-right);
    padding-bottom: 2px;
    will-change: transform;
  }
  .flash {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: 112px;
    height: 112px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    pointer-events: none;
    animation: fade 0.9s ease-out forwards;
  }
  @keyframes fade {
    0%, 60% { opacity: 1; }
    100% { opacity: 0; }
  }
  .status {
    position: absolute;
    right: calc(12px + var(--safe-right));
    bottom: 10px;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.6);
    color: var(--accent);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.06em;
    pointer-events: none;
  }
  .exit {
    position: absolute;
    top: calc(8px + var(--safe-top));
    right: calc(8px + var(--safe-right));
    color: #fff;
    background: rgba(0, 0, 0, 0.35);
    border-radius: 12px;
    z-index: 3;
  }
  .progress {
    flex: none;
    height: 4px;
    background: #6b6b70;
    z-index: 2;
  }
  .progress.fullscreen {
    height: calc(4px + var(--safe-bottom));
    border-bottom: var(--safe-bottom) solid #000;
  }
  .progress .fill {
    height: 100%;
    background: var(--accent);
    transform-origin: left;
    transform: scaleX(0);
  }
  .count {
    min-width: 40px;
    text-align: center;
    font-size: 20px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--text-2);
  }
  .stepper {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 6px;
    border-radius: 999px;
    background: var(--card-2);
    color: var(--text-2);
    font-size: 17px;
  }
  .stepper span {
    min-width: 56px;
    text-align: center;
    color: var(--text);
  }
  /* Narrow phones (e.g. iPhone with Display Zoom, 320pt wide): squeeze the footer so the
     next-song button stays on screen. */
  @media (max-width: 370px) {
    .bar.bottom { gap: 0; padding-left: calc(4px + var(--safe-left)); padding-right: calc(4px + var(--safe-right)); }
    .count { min-width: 30px; font-size: 18px; }
    .stepper { gap: 0; padding: 0 2px; }
    .stepper .icon { min-width: 38px; }
    .stepper span { min-width: 48px; font-size: 16px; }
  }
  .dim {
    position: absolute;
    inset: 0;
    background: #000;
    pointer-events: none;
    z-index: 5;
  }
  .hint {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: calc(80px + var(--safe-bottom));
    z-index: 6;
    padding: 12px 16px;
    border-radius: var(--radius);
    background: var(--card);
    color: var(--text);
    font-size: 14px;
    text-align: left;
  }
</style>
