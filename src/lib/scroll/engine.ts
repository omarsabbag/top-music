/** px/s needed to cover `distancePx` in `scrollSeconds`, adjusted by a percentage. */
export function computeSpeed(distancePx: number, scrollSeconds: number, speedAdjustPct: number): number {
  if (!(distancePx > 0) || !(scrollSeconds > 0)) return 0
  return (distancePx / scrollSeconds) * (1 + speedAdjustPct / 100)
}

/**
 * Auto-scroll state machine. Offset is pixels scrolled past the start position,
 * in [0, distance]. Time comes from an injectable ms clock.
 */
export class ScrollEngine {
  onChange?: () => void

  #now: () => number
  #distance = 0
  #offset = 0
  #seconds = 0
  #adjust = 0
  #playing = false
  #last = 0
  #stops: number[] = []

  constructor(now: () => number = () => performance.now()) {
    this.#now = now
  }

  get playing(): boolean {
    return this.#playing
  }
  get offset(): number {
    return this.#offset
  }
  get distance(): number {
    return this.#distance
  }
  get progress(): number {
    return this.#distance > 0 ? this.#offset / this.#distance : 1
  }
  get speed(): number {
    return computeSpeed(this.#distance, this.#seconds, this.#adjust)
  }

  setDistance(px: number): void {
    this.#advance()
    const fraction = this.#distance > 0 ? this.#offset / this.#distance : 0
    this.#distance = Math.max(0, px)
    this.#offset = fraction * this.#distance
  }

  /** Offsets where auto-scroll stops by itself ({pause}); play again to go on. */
  setStops(offsets: number[]): void {
    this.#stops = [...offsets].sort((a, b) => a - b)
  }

  setTiming(scrollSeconds: number, speedAdjustPct: number): void {
    this.#advance()
    this.#seconds = scrollSeconds
    this.#adjust = speedAdjustPct
  }

  play(): void {
    if (this.#playing || this.#distance <= 0 || this.#offset >= this.#distance || this.speed <= 0) return
    this.#playing = true
    this.#last = this.#now()
    this.onChange?.()
  }

  pause(): void {
    if (!this.#playing) return
    this.#advance()
    this.#playing = false
    this.onChange?.()
  }

  toggle(): void {
    if (this.#playing) this.pause()
    else this.play()
  }

  reset(): void {
    const wasPlaying = this.#playing
    this.#playing = false
    this.#offset = 0
    if (wasPlaying) this.onChange?.()
  }

  /** Jumps to a progress fraction (0–1) of the distance. */
  seek(fraction: number): void {
    this.#offset = Math.min(1, Math.max(0, fraction)) * this.#distance
    if (this.#playing) this.#last = this.#now()
  }

  dragBy(deltaPx: number): void {
    this.#offset = Math.min(this.#distance, Math.max(0, this.#offset + deltaPx))
  }

  tick(): void {
    if (!this.#playing) return
    const from = this.#offset
    this.#advance()
    // A stop crossed while auto-scrolling (not one we are sitting on) pauses right there.
    const stop = this.#stops.find((s) => s > from && s <= this.#offset)
    if (stop !== undefined && stop < this.#distance) {
      this.#offset = stop
      this.#playing = false
      this.onChange?.()
    } else if (this.#offset >= this.#distance) {
      this.#offset = this.#distance
      this.#playing = false
      this.onChange?.()
    }
  }

  #advance(): void {
    if (!this.#playing) return
    const now = this.#now()
    const dt = Math.max(0, now - this.#last) / 1000
    this.#last = now
    this.#offset = Math.min(this.#distance, this.#offset + this.speed * dt)
  }
}
