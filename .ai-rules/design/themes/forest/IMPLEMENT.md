# How to build the Forest theme in the app

This guide is for any AI coding agent, or any person, building the Forest theme into the app.
Everything here is decided and approved by the owner. Don't redesign. Match the mockups.

## Before you start

1. Read `CLAUDE.md` and every file it lists. Follow its work rules: plan first, show the plan, wait for "yes".
2. Read `.ai-rules/design/themes.md`, all of it. The Forest part ends with the "Chosen style: Forest glass" notes.
3. Look at the mockups in `.ai-rules/design/themes/forest/glass/`:
   - Main pages: `home-overview.png`, `home-dark-overview.png`, `history-overview.png`, `compare-overview.png`, `me-overview.png`, `category-overview.png`
   - Popups and detail pages: `popups-overview-1.png`, `popups-overview-2.png`, `detail-pages-overview.png`
   - In every overview, the light screens come first and the dark screens after them.
4. Work on branch `new-ui` only. Never push to `main`.

## Where the mockups come from (and why you can't copy them as they are)

The mockups are the real app with extra CSS added on top by a script (`glass/page.cjs`, `glass/mockup.cjs`).
The script finds elements by their look, for example "a rounded box with a solid fill". That works for
pictures, but not for the app. In the app, use real hooks: theme CSS variables, `[data-theme="forest"]`
selectors and data attributes on the components. The values below come from those scripts, so they are exact.

## Follow the Christmas theme pattern

Christmas is already built (TASK-034). Build Forest the same way:
- Theme list and switching: `src/theme/appearance.ts`. Forest is there with `built: false`. Set it to `true` when it is done.
- CSS: `src/index.css` has `[data-theme="christmas"]` and `.dark[data-theme="christmas"]` blocks, plus hooks
  such as `[data-xm-panel]`, `[data-xm-sheet]`, `[data-xm-solid]`, `[data-deco]`. Add a matching Forest block.
  Reuse those hooks where they fit, and add new ones only when needed.
- Decoration art: `src/theme/christmas/`. Put Forest art in `src/theme/forest/`.
- The theme colour for the browser bar is in `appearance.ts` (around line 263). Add Forest: light `#f6f2e7`, dark `#0a130d`.

## The rules that must not break

- The layout does not change. Same sizes, same places, same text.
- Decoration never covers text, amounts, buttons, inputs, icons or charts.
- Every part needs light and dark.
- Tailwind and CSS only, and JSDoc on every component and exported function (see `.ai-rules/AI.md`).

## Colours and variables (from `glass/page.cjs`)

| Variable | Light | Dark |
|---|---|---|
| `--blue` (accent, buttons) | `#1f5a3c` | `#2e7a52` |
| `--link` | `#1d5638` | `#9fd6b2` |
| `--highlight` | `#e3ece6` | `#17281e` |
| `--avatar` | `#dde8e0` | `#1c3226` |
| `--avatar-foreground` | `#1d5638` | `#9ed6b2` |
| `--card` | `#eef3ea` | `#13211a` |
| `--panel` | `#e8efe3` | `#0f1a14` |
| `--page`, `--glow-phone`, `--glow-main` | `transparent` | `transparent` |
| page background colour (under the photo) | `#f6f2e7` | `#0a130d` |
| muted text on glass | `#46534a` | `#b9c7bd` |

The Daily spending chart line stays purple (the app's own colour). The owner chose this on 2026-12-28.

Chart colours (both modes): `--donut-1:#d48fb3` (soft pink), `--donut-2:#8eb69b` (sage),
`--donut-3:#ecc36b` (honey), `--donut-4:#eb7f78` (coral). Spending ring: `--ring-over:#ee8a7f`, `--ring-near:#ecc36b`.

Selected segments, pills and chips (they are near-black in the default theme) become green with white text:
light `#1f5a3c`, dark `#2e7a52`.

## Compare: one colour per month

Compare can show up to 12 months, and each month has its own colour (bars, dot, label). The newest month is
first in this list, then the next older month, and so on. Chosen by the owner, 2026-12-28.

| # | Colour | Light | Dark |
|---|---|---|---|
| 1 (newest) | forest green | `#1f5a3c` | `#7cc59c` |
| 2 | honey | `#d4a72c` | `#e3bb55` |
| 3 | soft pink | `#c96f9e` | `#e09ac0` |
| 4 | coral | `#e0665e` | `#f08a82` |
| 5 | stream blue | `#3f7fa6` | `#79b0d4` |
| 6 | sage | `#7fa58b` | `#a8c9b2` |
| 7 | berry brown-red | `#9c3b3b` | `#c96a6a` |
| 8 | lavender | `#8a78c2` | `#b2a4e0` |
| 9 | bark brown | `#8a6243` | `#b48a68` |
| 10 | teal | `#2f8f89` | `#63bdb6` |
| 11 | pale banana | `#bfae3e` | `#ddd07a` |
| 12 | grey | `#7d847f` | `#a3aaa5` |

- Sage is kept far from the newest month, because it looks too much like the forest green.
- How the app does it now: `src/pages/Compare/index.tsx` has `MONTH_COLORS` and `MONTH_COLORS_CHRISTMAS`, and
  `monthColor()` uses `var(--month-newest)` for the newest month. Add a Forest list for months 2–12 in the same way,
  and set `--month-newest` to colour 1 in the Forest CSS block (light and dark).

## Background photo

- Light: `glass/glass-bg-light.png` (misty fir valley at sunrise).
- Dark: `glass/glass-bg-dark.png` (moonlit stream with still fireflies painted in; no animation).
- Original photos (as the owner sent them): `glass/originals/forest-light-original.webp` (1344×756) and
  `glass/originals/forest-dark-original.webp` (1672×941).
- `glass/make-glass-bg.py` turns the originals into the two backgrounds: it crops to a phone screen, fades the
  bottom, and for dark moves the frame so the moon shows and paints in the fireflies.
- Show it fixed behind everything: `position:fixed; inset:0; object-fit:cover; object-position:top`.
  Content sits above it. The photo already fades at the bottom.
- Make the files small for the web (WebP, a few hundred KB). Ask the owner before adding a big image.
- **Rights confirmed:** on 2026-12-28 the owner confirmed both photos may be used, and they are the final light and dark backgrounds. No need to ask again.

## Glass cards

Every card (`bg-card` boxes at the top level of a page or a popup) becomes frosted glass:

```css
background: rgba(255,253,246,.64);              /* dark: rgba(14,28,20,.56) */
backdrop-filter: blur(14px) saturate(1.25);
border: 1px solid rgba(255,255,255,.7);         /* dark: rgba(255,255,255,.16) */
box-shadow: inset 0 1px 0 rgba(255,255,255,.85), 0 8px 26px rgba(40,50,25,.14);
            /* dark: inset 0 1px 0 rgba(255,255,255,.16), 0 8px 26px rgba(0,0,0,.35) */
```

- **No white or solid fill inside glass.** Boxes inside a glass card (inputs, inner panels, list rows, month
  buttons) get `background: transparent` and only a thin line:
  `box-shadow: inset 0 0 0 1px rgba(60,70,50,.16)` (dark: `rgba(255,255,255,.14)`). The owner disliked white inner boxes.
- History's swipe rows: the row cover is see-through, so the whole list is one even glass card. The
  swipe actions behind a row must stay hidden until the user swipes.
- Very tall cards (History's list): browsers may drop the blur on very tall boxes. Give them a bit more
  tint: `rgba(255,253,246,.76)` (dark: `rgba(14,28,20,.74)`).
- Titles and notes that sit right on the photo (not in a card), like "Money", "Look", "By category" and the
  swipe hint, get a small frosted chip so they stay readable: `rgba(255,253,246,.72)` (dark `rgba(14,28,20,.55)`),
  radius 10px, padding 1px 10px.

## Money card (Home, History and Login)

Moss green with white text. Chosen by the owner and final. Gold was tried and rejected because it did not match the photos.
- Light: `linear-gradient(135deg,#6b8f5c 0%,#4f7445 55%,#3a5a34 100%)`, cards behind it `#3f6038`, `#2f4a2a`.
- Dark: `linear-gradient(135deg,#4d6e45 0%,#3b5a36 55%,#2b4428 100%)`, cards behind it `#2b4428`, `#1f331d`.
- Not glass. Add a thin light rim and a soft shine on top (`::after`, white .22 fading to 0).
- Don't add `position: relative` to it. It is absolutely placed, and that breaks it.

## Login page

- Mockup: `glass/login-overview.png` (light, then dark).
- Same background photo as the app. The logo stays as it is.
- Sample card stack: the front card is the moss money card. The two cards behind it are frosted glass, not solid.
- The title and the small text sit right on the photo, with **no box or chip behind them** (the owner rejected that).
  Put a soft fog band in the photo behind them instead. It is full width and fades in and out at its top and bottom:
  light `rgba(246,242,231,.8)`, dark `rgba(10,19,15,.72)`. Add a soft text glow: light `0 1px 14px rgba(255,250,235,.9)`,
  dark `0 1px 12px rgba(0,0,0,.5)`. Small text in light: `#3c4a40`.
- "Continue with Google" is the glossy green button.

## Income summary card

Deep forest green with white text, not glass.
- Light: `linear-gradient(135deg,#2f6f4c 0%,#24583c 55%,#1b4630 100%)`
- Dark: `linear-gradient(135deg,#2a6446 0%,#1f5238 55%,#173f2b 100%)`

## Buttons

- Big filled buttons (Add expense, Add to <day>, Add income) are glossy green:
  ```css
  background: linear-gradient(180deg,#36805a 0%,#24623f 50%,#1e5638 100%);
  border: 1px solid rgba(255,255,255,.22); color: #fff;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.3), inset 0 -2px 5px rgba(0,0,0,.12), 0 6px 16px rgba(31,90,60,.28);
  /* plus a faint top sheen: ::before, top 1px, height 38%, white .10 → 0 */
  ```
  Keep the gloss light. The owner asked for less gloss once.
- Selected chips and segments get a small gloss on the green:
  `background-image: linear-gradient(180deg,rgba(255,255,255,.22),transparent 55%)`, `border:1px solid rgba(255,255,255,.18)`.
- Other chips, round icon buttons (close X, arrows) and outline buttons (like "Done · see all of …") are frosted:
  `rgba(255,253,246,.42)` (dark `rgba(255,255,255,.07)`), blur 14px, white border (.75 light, .22 dark).

## Add expense button and menu bar

- The Add expense button sits **outside and above** the menu bar, and floats.
- The menu bar is a floating pill, round at top **and** bottom: 10px in from the sides and 4px up from the bottom,
  radius 30px, `rgba(240,243,236,.97)` (dark `rgba(13,24,18,.97)`), blur 16px, thin white border.
- The strip behind both is transparent, so the photo shows around them.

## Popups (sheets)

- The sheet is glass too, never plain white: `rgba(250,248,238,.6)` (dark `rgba(14,28,20,.72)`), blur 26px.
- The sheet sits above the menu bar.
- The dim layer behind it is light: `rgba(20,30,20,.22)` (dark `rgba(0,0,0,.42)`), so the forest still shows.
- Scroll fades painted in the old card colour (for example next to the category chips) leave a pale strip on glass.
  Make them fade to transparent, or drop them.
- Watch out: `backdrop-filter` on a parent traps `position:fixed` children. Make sure sheets aren't inside a glass card.

## Fir branches

- Art: `glass/fir-branches.js` (`firSpray(seed, size, withCone)` makes one SVG spray, and `placeSprays` places them).
  Port it to a React component in `src/theme/forest/`. Keep it as plain SVG, with no new packages.
- Full colour: stems `#7a5a3c`, needles in greens from `#3f6b4a` to `#93b892`, some pine cones.
  In dark mode: `filter: brightness(.6) saturate(.85)`.
- Branches sit at card corners and run off the card edge, but **never over text or controls**.
  The mockup shrinks a branch until it clears, or removes it. In the app, place them by hand per card instead.
- Sizes used on Home: money card top-right 120 (with cone), bottom-left 90, bottom-right 70. Today and Avg tiles
  bottom corners about 62. Days tile bottom-right 58. By category: corners 100–130, top-right with cone.
- History has no branches (its cards have no free corners). That is fine.

## Screens with no mockup: decided rules (owner approved, 2026-12-28)

These have no picture. Build them from the nearest screen, with these rules:

- **Edit expense popup:** the same as Add expense (the same component). A Delete button is a frosted button with
  red text, like "Sign out" on Me. Never solid red.
- **Add to home screen:** the same as the other popups. Glass sheet above the menu bar, the light dim behind it,
  no white fill inside, and round icon buttons frosted.
- **Compare Filter:** the same as the month picker popup. Glass card; selected items glossy green; the other items frosted.
- **Month buttons (Jan…Dec) in the month pickers (Home, History, Compare's Add month):** frosted. The selected
  month is glossy green with white text. Keep the ✓ marks on months already shown.
- **Themes & Color page, the Forest card** (`src/theme/appearance.ts`, the `forest` entry):
  - `preview`: `linear-gradient(140deg,#6b8f5c,#3a5a34 55%,#1f3a26)` (moss to deep forest). Use a gradient like Christmas does, not a photo.
  - `dots`: `["#1f5a3c", "#6b8f5c"]` (forest green and moss).
  - `built: true` once Forest works.
  - When Forest is the active theme, the selected card's border and the "Now" badge are Forest green: light `#1f5a3c`, dark `#2e7a52`.
- **No gold anywhere in Forest.** Gold was tried for the money card and rejected. The money card is moss. If you
  still see gold in a mockup or note, pull `new-ui` again: the files are updated.
- **PC (wide screen) layout:** only phone mockups exist. Use the same rules (glass cards, moss money card, glossy
  and frosted buttons, the photo fixed behind). Ask the owner before inventing any new decoration.

When something is still unclear, ask the owner instead of guessing.

## Checks before you say it is done

- Compare every page and popup with the overview PNGs, in light and dark.
- Run the browser tests in `tests/e2e/` (see its README).
- Check text contrast on glass over the brightest part of the photo.
- Make sure the Color and Christmas themes look exactly as before.
- Then update `TASKS.md` (TASK-033), `HANDOFF.md` and `themes.md`.
