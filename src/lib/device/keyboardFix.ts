/**
 * iOS can leave the page shifted after the on-screen keyboard closes: the text looks right
 * but taps land somewhere else until the page is scrolled. A tiny scroll once the keyboard
 * is gone makes iOS line the page up with the screen again.
 */
export function installKeyboardFix(): () => void {
  const isField = (el: Element | null) =>
    el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
  let timer: ReturnType<typeof setTimeout> | undefined
  const realign = () => {
    clearTimeout(timer)
    // Wait for the keyboard to finish sliding away.
    timer = setTimeout(() => {
      if (isField(document.activeElement)) return
      const x = scrollX
      const y = scrollY
      scrollTo(x, y + 1)
      scrollTo(x, y)
    }, 350)
  }
  const onFocusOut = () => realign()
  let lastH = window.visualViewport?.height ?? innerHeight
  const onViewport = () => {
    const h = window.visualViewport?.height ?? innerHeight
    if (h > lastH + 100) realign() // the keyboard went away
    lastH = h
  }
  document.addEventListener('focusout', onFocusOut)
  window.visualViewport?.addEventListener('resize', onViewport)
  return () => {
    clearTimeout(timer)
    document.removeEventListener('focusout', onFocusOut)
    window.visualViewport?.removeEventListener('resize', onViewport)
  }
}
