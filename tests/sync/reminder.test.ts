import { expect, test, vi } from 'vitest'
vi.mock('../../src/lib/state.svelte', () => ({}))
const { needsReminder } = await import('../../src/lib/sync/actions')

const DAY = 86_400_000
test('nothing pending → no reminder', () => expect(needsReminder([], 0, 100 * DAY)).toBe(false))
test('last send older than 14 days with pending → reminder', () => expect(needsReminder([50 * DAY], 1 * DAY, 20 * DAY)).toBe(true))
test('recent send → no reminder', () => expect(needsReminder([19 * DAY], 10 * DAY, 20 * DAY)).toBe(false))
test('never sent: oldest pending older than 14 days → reminder', () => expect(needsReminder([1 * DAY, 19 * DAY], null, 20 * DAY)).toBe(true))
test('never sent: all pending recent → no reminder', () => expect(needsReminder([10 * DAY], null, 20 * DAY)).toBe(false))
