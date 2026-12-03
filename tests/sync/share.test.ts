import { afterEach, expect, test, vi } from 'vitest'
import { shareOrDownload } from '../../src/lib/sync/files'

const file = () => new File(['x'], 'top-music-backup.json')
const setNav = (canShare: boolean, share: () => Promise<void>) => {
  Object.defineProperty(navigator, 'canShare', { value: () => canShare, configurable: true })
  Object.defineProperty(navigator, 'share', { value: share, configurable: true })
}
afterEach(() => vi.restoreAllMocks())

test('share success → shared', async () => {
  setNav(true, async () => {})
  expect(await shareOrDownload(file())).toBe('shared')
})

test('user cancels → cancelled', async () => {
  setNav(true, async () => { throw new DOMException('x', 'AbortError') })
  expect(await shareOrDownload(file())).toBe('cancelled')
})

test('share fails for another reason → failed, no silent download', async () => {
  setNav(true, async () => { throw new DOMException('x', 'NotAllowedError') })
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  expect(await shareOrDownload(file())).toBe('failed')
  expect(click).not.toHaveBeenCalled()
})

test('no share support → downloaded', async () => {
  setNav(false, async () => {})
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => {}
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  expect(await shareOrDownload(file())).toBe('downloaded')
})

test('forced download skips the share sheet', async () => {
  const share = vi.fn(async () => {})
  setNav(true, share)
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => {}
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  expect(await shareOrDownload(file(), { download: true })).toBe('downloaded')
  expect(share).not.toHaveBeenCalled()
})
