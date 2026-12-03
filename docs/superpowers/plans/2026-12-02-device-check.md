# Device check — 2026-12-02

Device: iPhone 12, Display Zoom on (320 × 693 pt), installed from Safari to the Home Screen.

| Check | Result |
|---|---|
| Smooth auto-scroll | OK ("funcionando muito bem") |
| Tap play/pause, drag while playing | OK |
| Buttons locked while playing | OK |
| Font size −/+ | Fixed: iOS double-tap zoom (touch-action: manipulation) |
| Fullscreen | Fixed: exit button tap was captured by the lyric area |
| Brightness overlay | Fixed: added preview where the slider is |
| Installed app — bottom gap | Fixed: iOS 26 short viewport (WebKit 301108), html/.live min(100lvh, 100% + safe-top) |
| Installed app — top blur | iOS system edge effect down to ~65 pt (safe-top 39 pt). No opt-out. User chose to keep the layout as is (option C). |
| Wake lock / pedal | No issues reported |

Diagnostics page kept at `#/debug` (link on the home screen) for future layout issues.
