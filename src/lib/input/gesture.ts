export const TAP_MAX_PX = 10
export const TAP_MAX_MS = 300

export function classifyGesture(dx: number, dy: number, elapsedMs: number): 'tap' | 'drag' {
  return Math.hypot(dx, dy) < TAP_MAX_PX && elapsedMs < TAP_MAX_MS ? 'tap' : 'drag'
}
