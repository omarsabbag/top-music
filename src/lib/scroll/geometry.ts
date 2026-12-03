/** Pixels kept above the {start} line so its orange arrow is not cut off. */
export const START_MARGIN = 6

/**
 * Where the lyrics sit when the song opens, and how far they travel.
 * Opens with the {start} line (or the first line) at the top of the screen; ends with the
 * last line flush with the bottom. startY is the content's translateY at offset 0.
 */
export function scrollGeometry(contentH: number, viewportH: number, startTop: number): { startY: number; distance: number } {
  const maxScroll = Math.max(0, contentH - viewportH)
  const startScroll = Math.min(maxScroll, Math.max(0, startTop - START_MARGIN))
  return { startY: startScroll ? -startScroll : 0, distance: maxScroll - startScroll }
}
