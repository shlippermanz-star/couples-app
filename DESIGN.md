# Design: "Members' club"

Mood: a private members' club card. Dark, calm, expensive. Thin brass lines instead of boxes and shadows. One accent colour only.

## Colour
| Token | Hex | Use |
|---|---|---|
| --bg | #0F241D | page background (deep green) |
| --bg-deep | #0A1A15 | behind sheets, inputs |
| --panel | #132E25 | raised areas, map |
| --ink | #EDE6D6 | main text |
| --muted | #8FA198 | labels, secondary text |
| --brass | #C9B27A | the single accent: active tab, numbers, buttons, lines |
| --line | #C9B27A55 | hairline borders |
| --line-soft | #C9B27A22 | row dividers |

## Type
- Display: Gilda Display 400 (page titles 34px, card titles 18-24px, big numbers 40px)
- Body/UI: Manrope 300/400/600, 14-16px
- Small labels: Manrope 11px, uppercase, letter-spacing .12-.22em, --muted

## Shape and spacing
- Radius: 4px on cards, 2px on photos and chips, 50% only on the + button and map pins
- Borders: 1px --line. No drop shadows.
- Page padding 18px. Gaps 10px in grids, 12px row padding.

## Components
- Bottom bar: HOME, JOURNAL, round brass-outlined +, ATLAS, PLANS. Active item in --brass.
- Tabs inside a page: uppercase small labels, active one brass with 1px brass underline.
- Chips: 1px --line, active chip filled brass with --bg text.
- Bucket list checkbox: brass outlined diamond, filled when done.
- Progress: 2px brass line on --line track.
- Photo cards: photo top, Gilda title, meta row in small caps labels.
