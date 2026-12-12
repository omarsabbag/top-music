// Where each song's lyrics were left on the show screen (progress 0–1), so the song can
// continue from there when "Lyrics always open at the top" is off. This device only.
const KEY = 'tm.scrollPos'

function readAll(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

export function savedPosition(songId: string): number {
  const p = readAll()[songId]
  return typeof p === 'number' && p > 0 && p < 1 ? p : 0
}

/** A song left at its end starts again from the top next time. */
export function savePosition(songId: string, progress: number): void {
  const all = readAll()
  if (progress > 0 && progress < 0.999) all[songId] = progress
  else delete all[songId]
  localStorage.setItem(KEY, JSON.stringify(all))
}
