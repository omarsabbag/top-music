// The last song opened from each setlist, so the setlist page can show where the show is.
// Kept on this device only (localStorage): it survives leaving the setlist and closing the app.
const KEY = 'tm.lastPlayed'

function readAll(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

export function lastPlayed(setlistId: string): string | null {
  const id = readAll()[setlistId]
  return typeof id === 'string' ? id : null
}

export function rememberPlayed(setlistId: string, songId: string): void {
  localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [setlistId]: songId }))
}
