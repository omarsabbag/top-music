/** Session-wide reactive state shared between screens. */
export const session = $state({
  /** True after the first mapped pedal key arrives in this session. */
  pedalSeen: false,
  /** True once the "screen may sleep" hint was shown in this session. */
  wakeHintShown: false,
})
