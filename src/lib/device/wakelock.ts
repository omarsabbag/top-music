type Sentinel = { release(): Promise<void>; released?: boolean }

/** Keeps the screen awake; re-acquires when the app becomes visible again. */
export async function acquireWakeLock(): Promise<{ supported: boolean; release: () => void }> {
  const wl = (navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<Sentinel> } }).wakeLock
  if (!wl) return { supported: false, release: () => {} }

  let sentinel: Sentinel | null = null
  let active = true
  const request = async () => {
    try {
      sentinel = await wl.request('screen')
    } catch {
      sentinel = null
    }
  }
  const onVisible = () => {
    if (active && document.visibilityState === 'visible') void request()
  }

  await request()
  document.addEventListener('visibilitychange', onVisible)
  return {
    supported: sentinel !== null,
    release: () => {
      active = false
      document.removeEventListener('visibilitychange', onVisible)
      void sentinel?.release().catch(() => {})
      sentinel = null
    },
  }
}
