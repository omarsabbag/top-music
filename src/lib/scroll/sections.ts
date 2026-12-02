export type SectionState = 'past' | 'current' | 'future'

/** `tops` are section top positions (ascending) in the same coordinate space as `readingY`. */
export function sectionStates(tops: number[], readingY: number): SectionState[] {
  let current = -1
  tops.forEach((top, i) => {
    if (top <= readingY) current = i
  })
  return tops.map((_, i) => (i < current ? 'past' : i === current ? 'current' : 'future'))
}
