/** Parses "m:ss" / "mm:ss" into seconds. Anything else → null. */
export function parseDuration(s: string | undefined | null): number | null {
  if (typeof s !== 'string') return null
  const m = /^(\d{1,3}):([0-5]\d)$/.exec(s.trim())
  if (!m) return null
  return Number(m[1]) * 60 + Number(m[2])
}

/** Formats seconds as "m:ss". */
export function formatDuration(sec: number): string {
  const total = Math.max(0, Math.round(sec))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}
