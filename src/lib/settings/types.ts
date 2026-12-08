export const FONT_FAMILIES = ['Inter', 'Helvetica', 'Roboto Condensed', 'Sofia Sans Extra Condensed', 'Barlow Condensed', 'Georgia', 'Atkinson Hyperlegible'] as const
export type FontFamily = (typeof FONT_FAMILIES)[number]

export type DisplaySettings = {
  fontFamily: FontFamily
  /** pt, 14–72 */
  fontSize: number
  textColor: string
  backgroundColor: string
  chordColor: string
  showChords: boolean
  /** Small arrow at the right edge on the reading line of the show screen. */
  showMarker: boolean
  /** Dashed line across the screen, under the lyrics, on the reading line. */
  showLine: boolean
  /** Color of the marker arrow and line. */
  markerColor: string
  /** %, 10–100 (dimming overlay) */
  brightness: number
  /** %, −50–50 */
  speedAdjust: number
  /** Line spacing, % of the font size (125 = 1.25) */
  lineHeight: number
}

export const SKIN_FIELDS = [
  'fontFamily',
  'fontSize',
  'lineHeight',
  'textColor',
  'backgroundColor',
  'chordColor',
  'markerColor',
  'speedAdjust',
  'brightness',
] as const
export type SkinField = (typeof SKIN_FIELDS)[number]

export type Skin = {
  id: string
  name: string
  overrides: Partial<Pick<DisplaySettings, SkinField>>
  updatedAt: number
  deletedAt: number | null
}

export const DEFAULT_ACCENT = '#D4F55A'
/** Default interface (accent) color: blue. */
export const DEFAULT_INTERFACE_COLOR = '#4FC3F7'
export const FALLBACK_SCROLL_SECONDS = 210

export const FONT_SIZE_MIN = 14
export const FONT_SIZE_MAX = 72
export const BRIGHTNESS_MIN = 10
export const BRIGHTNESS_MAX = 100
export const SPEED_ADJUST_MIN = -50
export const SPEED_ADJUST_MAX = 50
export const LINE_HEIGHT_MIN = 90
export const LINE_HEIGHT_MAX = 200

export const DEFAULT_PROFILE: DisplaySettings = {
  fontFamily: 'Inter',
  fontSize: 28,
  textColor: '#FFFFFF',
  backgroundColor: '#000000',
  chordColor: DEFAULT_ACCENT,
  showChords: true,
  showMarker: false,
  showLine: false,
  markerColor: DEFAULT_ACCENT,
  brightness: 100,
  speedAdjust: 0,
  lineHeight: 125,
}
