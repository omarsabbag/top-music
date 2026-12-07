import { afterEach, expect, test, vi } from 'vitest'
import { newId } from '../../src/lib/db/store'

afterEach(() => vi.unstubAllGlobals())

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

test('ids are made even where randomUUID is missing (plain http on the local network)', () => {
  const real = globalThis.crypto
  vi.stubGlobal('crypto', { getRandomValues: real.getRandomValues.bind(real) })
  expect(crypto.randomUUID).toBeUndefined()
  const a = newId()
  const b = newId()
  expect(a).toMatch(UUID)
  expect(b).toMatch(UUID)
  expect(a).not.toBe(b)
})
