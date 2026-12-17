# Design

Picked by Sensei in December 2026, after several rounds of options (see project-files/design-options/ rounds 2 to 7).

## Feel
Simple and bold, with sharp corners (no rounded cards), 2px lines in place of shadows, and big serif numbers and titles. Each page does one job. The menu holds everything else.

## Colours
There are 10 colour schemes, all in `src/lib/themes.js`. Each person picks their own in Us > Colours or at the bottom of the menu, and the choice is saved on their phone. The default is **Sage classic**.
Every scheme fills the same slots, and these become the CSS variables the styles use:
- `--bg` page, `--panel` cards and inputs, `--ink` text, `--muted` small text
- `--soft` pale blocks and chips, `--accent` buttons, ticks and active chips (`--on-accent` is the text on them)
- `--block` the big header blocks on Home and the menu (`--on-block` and `--block-muted` for the text on them)
- `--hi` highlighted text and links, `--line` borders
- `--glob`/`--land` for the globe on a page, and `--dglob`/`--dland`/`--dpin` for the globe inside a header block

Rule: no pink in the sage, olive, eucalyptus, walnut or pale sage schemes, and that includes placeholder photos.

## Type
- Display: Gilda Display 400 for page titles (36px), the menu (34px), big numbers (40 to 108px) and card titles (20 to 30px).
- Interface: Space Grotesk 400/500/700, 13 to 16px. Labels are sentence case, never all caps.

## Layout
- Top bar: a square menu button at top left and a square + at top right. The page name sits in small text between them.
- Menu: a full-screen block-coloured panel with big serif page names, a one-line description of each, and colour swatches at the bottom.
- Home: a block-coloured hero holding the date, both names, the days-together count, and the spinning globe cut off at the right edge. Under it: this-day photo rings by year, two cards (next countdown, To do progress), the latest memory, then actions.
- This day: a framed photo with tap-through progress bars, a caption, and a year slider. Arrows move to the day before or after.
- Travel: a spinnable d3 globe with pins. Tapping a pin spins to that place and shows a place card with 4 photos. There is also a list view.
- To do: a progress bar, category chips, square tick boxes, and a "Can't decide?" card that links to Date ideas.
- Date ideas: a pick card with a Spin button, a Love/OK/Skip grid with a column for each person, budget and time chips, season and To do toggles, and your own ideas. Saved for both of you in `settings.idea_prefs`.
