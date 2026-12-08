import { describe, expect, test } from 'vitest'
import { editTarget, effectiveScrollSeconds, resolveSettings } from '../../src/lib/settings/resolve'
import { DEFAULT_PROFILE, type DisplaySettings, type Skin } from '../../src/lib/settings/types'

const song: DisplaySettings = { ...DEFAULT_PROFILE, fontSize: 27 }
const skin: Skin = {
  id: 's1',
  name: 'Warm paper',
  overrides: { textColor: '#5A3E2B', backgroundColor: '#E8D9BE' },
  updatedAt: 1,
  deletedAt: null,
}

describe('DEFAULT_PROFILE', () => {
  test('matches the spec defaults', () => {
    expect(DEFAULT_PROFILE).toEqual({
      fontFamily: 'Inter',
      fontSize: 28,
      textColor: '#FFFFFF',
      backgroundColor: '#000000',
      chordColor: '#D4F55A',
      showChords: true,
      showMarker: false,
      showLine: false,
      markerColor: '#D4F55A',
      brightness: 100,
      speedAdjust: 0,
      lineHeight: 125,
    })
  })
})

describe('line spacing', () => {
  test('settings saved before line spacing existed get the default (125%)', () => {
    const old = { ...DEFAULT_PROFILE } as Partial<DisplaySettings>
    delete old.lineHeight
    expect(resolveSettings(old as DisplaySettings, null).lineHeight).toBe(125)
  })
  test('a skin can override line spacing', () => {
    const skin: Skin = { id: 'k', name: 'Tight', overrides: { lineHeight: 100 }, updatedAt: 0, deletedAt: null }
    expect(resolveSettings(DEFAULT_PROFILE, skin).lineHeight).toBe(100)
  })
})

describe('resolveSettings', () => {
  test('no skin returns the song settings', () => {
    expect(resolveSettings(song, null)).toEqual(song)
  })
  test('skin overrides only its fields', () => {
    expect(resolveSettings(song, skin)).toEqual({ ...song, textColor: '#5A3E2B', backgroundColor: '#E8D9BE' })
  })
  test('does not mutate the song', () => {
    resolveSettings(song, skin)
    expect(song.textColor).toBe('#FFFFFF')
  })
})

describe('editTarget', () => {
  test('field not overridden by the skin goes to the song', () => {
    expect(editTarget('fontSize', skin)).toBe('song')
  })
  test('field overridden by the skin goes to the skin', () => {
    expect(editTarget('textColor', skin)).toBe('skin')
  })
  test('no skin always goes to the song', () => {
    expect(editTarget('textColor', null)).toBe('song')
  })
})

describe('effectiveScrollSeconds', () => {
  test('falls back to 210 s', () => expect(effectiveScrollSeconds({})).toBe(210))
  test('uses duration', () => expect(effectiveScrollSeconds({ duration: 252 })).toBe(252))
  test('prefers scrollDuration', () =>
    expect(effectiveScrollSeconds({ duration: 252, scrollDuration: 238 })).toBe(238))
})
