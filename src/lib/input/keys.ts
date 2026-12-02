export const ACTIONS = ['playPause', 'next', 'prev', 'nudgeBack', 'nudgeForward'] as const
export type Action = (typeof ACTIONS)[number]

/** KeyboardEvent.key values per action. */
export type KeyMap = Record<Action, string[]>

export const ACTION_LABELS: Record<Action, string> = {
  playPause: 'Play / Pause',
  next: 'Next song',
  prev: 'Previous song',
  nudgeBack: 'Scroll back a little',
  nudgeForward: 'Scroll forward a little',
}

export const DEFAULT_KEYMAP: KeyMap = {
  playPause: [' ', 'Enter'],
  next: ['PageDown', 'ArrowRight'],
  prev: ['PageUp', 'ArrowLeft'],
  nudgeBack: ['ArrowUp'],
  nudgeForward: ['ArrowDown'],
}

export function actionForKey(map: KeyMap, key: string): Action | null {
  for (const action of ACTIONS) if (map[action]?.includes(key)) return action
  return null
}

export function assignKey(map: KeyMap, action: Action, key: string): KeyMap {
  const out = {} as KeyMap
  for (const a of ACTIONS) out[a] = (map[a] ?? []).filter((k) => k !== key)
  out[action] = [...out[action], key]
  return out
}

export function keyLabel(key: string): string {
  return key === ' ' ? 'Space' : key
}
