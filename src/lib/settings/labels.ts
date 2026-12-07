import type { DisplaySettings } from './types'

export const FIELD_LABELS: Record<keyof DisplaySettings, string> = {
  fontFamily: 'Font',
  fontSize: 'Font size',
  lineHeight: 'Line spacing',
  textColor: 'Text color',
  backgroundColor: 'Background',
  chordColor: 'Chord color',
  showChords: 'Show chords',
  showMarker: 'Show marker',
  showLine: 'Show line',
  markerColor: 'Marker color',
  brightness: 'App brightness',
  speedAdjust: 'Fine-tune speed',
}
