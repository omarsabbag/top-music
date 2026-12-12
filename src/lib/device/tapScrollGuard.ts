/**
 * When a long text box is tapped, iOS often scrolls the page even though the tapped spot
 * is already in view (it scrolls to "reveal" the whole box). This undoes that scroll for a
 * short moment after a tap, as long as the tapped spot stays visible above the keyboard.
 * Drags (the user scrolling the page) are left alone.
 */
export function guardTapScroll(el: HTMLElement, opts: { topInset?: () => number; windowMs?: number } = {}): () => void {
  const windowMs = opts.windowMs ?? 700
  let start: { x: number; y: number; scrollY: number } | null = null
  let armed: { pageY: number; scrollY: number; until: number } | null = null

  const onDown = (e: PointerEvent) => {
    start = { x: e.clientX, y: e.clientY, scrollY }
    armed = null
  }
  const onUp = (e: PointerEvent) => {
    if (!start) return
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10 || Math.abs(scrollY - start.scrollY) > 10
    if (!moved) armed = { pageY: start.scrollY + start.y, scrollY: start.scrollY, until: performance.now() + windowMs }
    start = null
  }
  const onCancel = () => {
    start = null
  }
  const onScroll = () => {
    if (!armed) return
    if (performance.now() > armed.until) return void (armed = null)
    const vv = window.visualViewport
    const visibleH = (vv?.height ?? innerHeight) - 40 // room for the caret above the keyboard
    const top = opts.topInset?.() ?? 0
    // Where the tapped spot would sit on screen if the page had not moved.
    const spot = armed.pageY - armed.scrollY
    if (spot >= top && spot <= visibleH) scrollTo(scrollX, armed.scrollY)
  }

  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointerup', onUp)
  el.addEventListener('pointercancel', onCancel)
  addEventListener('scroll', onScroll)
  return () => {
    el.removeEventListener('pointerdown', onDown)
    el.removeEventListener('pointerup', onUp)
    el.removeEventListener('pointercancel', onCancel)
    removeEventListener('scroll', onScroll)
  }
}
