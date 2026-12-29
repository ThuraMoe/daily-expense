# How to draw and build the New Year theme

This guide is for Duet (or any AI coding agent or person). It covers two jobs:

- **Part 1: drawing.** Make the mockups for the pages that are not drawn yet, and get the owner's OK.
- **Part 2: building.** Put the New Year theme into the app, in light and dark, on phone and PC.

Home is drawn and its design is decided. Copy Home's look to every other page. Don't redesign it.

## Time matters

The New Year theme shows from **29 Dec to 4 Jan**. The owner wants it live **this year**.

- Work in small steps that can ship one by one.
- **First release:** the colours on every page, plus the Home decorations, in light and dark, on phone and PC.
- **Second release:** decorations on the other pages, once the owner OKs their mockups.
- Still show the owner each step before you merge. Merge to `main` only when the owner says so.

## Before you start

1. Read `CLAUDE.md` and every file it lists. Follow its work rules: plan first, show the plan, wait for "yes".
2. Read `.ai-rules/design/themes.md`. It has the date rules and the overlap rule. Christmas runs until 28 Dec, and New Year starts on 29 Dec.
3. Read `.ai-rules/design/themes/forest/IMPLEMENT.md`. New Year follows the same pattern and the same rules. This guide only covers what is different.
4. Work on branch `new-ui` only.

## What is in this folder

| Path | What it is |
|---|---|
| `reference/owner-chatgpt-home.webp` | **The owner's chosen design** (made with ChatGPT). This is what we match. |
| `reference/owner-first-idea.webp` | The owner's first idea. It was replaced by the one above. Don't use it. |
| `reference/asset-crops/` | Pieces cut from the ChatGPT picture (see "About the asset crops" below). |
| `mockups/home-phone.webp` | Home on a phone, 390 wide. Light is the top row, dark is the bottom row. Left to right: top of the page, middle, bottom. |
| `mockups/home-pc-1280.webp`, `home-pc-1440.webp`, `home-pc-1920.webp` | Home on PC. Light is the top row, dark is the bottom row. The left picture is the top of the page; the right picture is scrolled down. |
| `mockups/screens/` | The same Home mockups, one file per screen, for side-by-side checks: `phone-390-{light,dark}-{top,middle,bottom}.webp` and `pc-{1280,1440,1920}-{light,dark}-{top,scrolled}.webp`. |
| `tools/mockup.cjs` | The script that made the mockups. It holds every exact value. |
| `tools/firework.cjs` | Draws a firework that looks real, as SVG. |
| `tools/great-vibes.woff2` | The handwriting font for "Happy New Year 2027" (Great Vibes, SIL Open Font License). |
| `tools/icons.json` | Gift and fir-tree icons (Fluent Emoji Flat, MIT license). |

### About the asset crops

The pictures in `reference/asset-crops/` are cut straight from the ChatGPT picture. Their own README says so too.

- **Use only `background.png`.** It is the light mode page background: lanterns on a branch, a firework, the sunset and the purple mountains.
- **Don't use the others as backgrounds.** They have text and amounts baked in (like "$****", "Family", "Dec 1 – 28"). They also have no see-through parts. Use them only to compare the look.
- `background.png` is only 356 px wide, so it looks soft on a phone. It is too small for PC. Ask the owner for bigger pictures (see "Questions for the owner").

## How the mockups are made

The mockup is the real app (the test server on port 5199) with CSS and SVG added on top by `tools/mockup.cjs`.
It starts from the Color · Blue theme and overrides it. The script finds elements by their text or look. That's fine for pictures, but not for the app.
In the app, use the theme hooks: `[data-theme="newyear"]` CSS variables and data attributes on components, as Christmas and Forest do.

Run it from the repo root, with the test server running (`npm run test:server`):

```bash
node .ai-rules/design/themes/newyear/tools/mockup.cjs light /tmp/ny-light.png
```

```bash
VW=1440 VH=900 node .ai-rules/design/themes/newyear/tools/mockup.cjs dark /tmp/ny-pc-dark.png
```

## Owner approval: compare with the mockups, then ask

The Home mockups in `mockups/` are the approved target. **The owner approves every step from a side-by-side picture.** Don't approve anything yourself.

1. Take screenshots of your work at the same sizes and scroll places as the files in `mockups/screens/` (phone 390: top, middle and bottom; PC 1280, 1440 and 1920: top and scrolled), in light and dark. For screenshots of the app itself, use the test server with fake data, the same as the mockup script, so the numbers match.
2. Put each of your screenshots next to its mockup: the mockup on the left, yours on the right, with a label on each. Make one overview picture for light and one for dark.
3. Write a short list of every difference you see, card by card: colour, position, size, decoration, anything missing or extra. Say which ones are on purpose and why.
4. Send the overviews and the list to the owner. Ask: "Is this OK, or what should change?"
5. Wait for the owner's OK before you merge or start the next step. If the owner asks for a change, fix it and compare again.

For pages that have no mockup from me (Part 1), your own approved drawing becomes the target. Compare the app with it in the same way.

---

# Part 1: drawing the pages that are not drawn

## What to draw

The pages are the same list as Forest. For each page, draw light and dark, on phone (390) and on PC (1440). Also check 1280 and 1920.

- History, Compare, Me, Category detail, Income, Themes & Color, Login
- Popups: Add expense, Edit expense, Currencies, Spending limits, Add month, Month picker, Compare Filter, Add to home screen, confirm dialogs

## How to draw them

- Extend `tools/mockup.cjs` (or copy it) with one page at a time. Reuse its helpers: `burst()` (a firework), `twinkle()` (a small star), the sky scene and the hills-with-firs strip.
- Use the same colours and the same kinds of decoration as Home. Nothing new without asking the owner.
- Put decoration only in empty space. **Check every picture**: does any decoration touch text, an amount, a button, an icon or a chart? If yes, move it.
- Make overview pictures like Home's (light row on top, dark row below) and send them to the owner.
- **Show the owner first. Save to the repo only after the owner says OK.**

## Rules for each kind of page (use these if there is no time to draw)

- **Page background:** the same sky as Home, at the top of every page. Light uses `background.png`; dark uses the drawn night sky.
- **Cards:** light `#fffbfd`, dark `#201838`. No decoration inside lists or rows.
- **Big empty cards** (an empty state, or a card with a chart): one or two small fireworks in empty corners, and the hills-with-firs strip at the bottom. The strip is 56 px tall and sits behind the content.
- **Summary money cards** (History "Spent in December", the Income card): the money gradient with the sunset and mountains art. No greeting text and no gift on them; those are only on Home.
- **Main buttons:** the purple gradient. Big phone-wide buttons also get two small sparkles, left and right of the label.
- **Popups:** cards in the card colour, with the purple accent. Add expense gets the purple button with sparkles. No other decoration in popups.
- **Selected chips, segments and month buttons:** solid purple (`--blue`) with white text.
- **Login:** the sky and mountains at the top, plus the money card with the greeting, like Home. Ask the owner before you add more.

---

# Part 2: building it in the app

## Follow the Christmas and Forest pattern

- **Theme entry:** `src/theme/appearance.ts`, `id: "newyear"`. Set `built: true` when it's done.
  Change its preview to `linear-gradient(140deg,#7b5bc9,#5f3fb0 55%,#43288a)` and its dots to `["#5f3fb0", "#f5b73b"]`.
  The dates (29 Dec – 4 Jan, and the overlap rule) are already there.
- **Browser bar colour:** the same file, around line 263. Light `#f6ebf6`, dark `#151029`.
- **CSS:** add `[data-theme="newyear"]` and `.dark[data-theme="newyear"]` blocks to `src/index.css`.
- **Art:** put it in `src/theme/newyear/`: the background picture(s) as `.webp`, the font, and the SVG parts.
- **Decoration components:** add `src/components/theme/NewYear.tsx`, like `Christmas.tsx` and `Forest.tsx`. Each part shows only when the theme is New Year, and shows nothing in other themes.
- **Themes page card:** the selected border and the "Now" badge use `--blue`.

## Colours and variables (exact, from `tools/mockup.cjs`)

| Variable | Light | Dark |
|---|---|---|
| `--blue` (accent, buttons, selected) | `#5b37b0` | `#7a52d6` |
| `--link` | `#5b37b0` | `#b9a0ff` |
| `--highlight` | `#efe7fb` | `#2a2050` |
| `--card`, `--popover` | `#fffbfd` | `#201838` |
| `--panel` | `#f5ede6` | `#171030` |
| `--soft` | `#f8f1ea` | `#251c42` |
| `--border` | `#efe4da` | `rgba(255,255,255,.08)` |
| page background (under the sky) | `#f6ebf6` | `#151029` |
| `--money-gradient` | `linear-gradient(135deg,#7b5bc9 0%,#5f3fb0 48%,#43288a 100%)` | `linear-gradient(135deg,#5a3aa0 0%,#3f2580 50%,#2a1760 100%)` |
| `--money-behind-1` / `--money-behind-2` | `#4a2c8e` / `#341d6c` | `#2c1a62` / `#1e1148` |
| `--money-left` | `#4b2c95` | `#3f2580` |
| `--ring-near` (spending ring) | `#f5b73b` | `#f5b73b` |
| `--avatar` / `--avatar-foreground` | `#ffffff` / `#5b37b0` | `#2a2050` / `#b9a0ff` |
| `--chart-violet` (Daily spending line) | `#8a2be2` | `#c58cff` |
| `--money-shadow` | `rgba(70,40,140,.35)` | same |
| `--button-shadow` | `rgba(80,45,160,.35)` | same |
| `--glow-phone`, `--glow-main` | the page colour | the page colour |
| Top titles inner cards | `#f1e8f8` | `#2c2150` |
| big Add expense button | `linear-gradient(135deg,#7b5bc9,#4f2f9e)` | `linear-gradient(135deg,#7a52d6,#4e2ea8)` |

Leave the donut colours and `--good` / `--warn` as they are in the Color theme. Check that green and red text is easy to read in dark.

## The sky at the top of the page

- **Light, phone:** `reference/asset-crops/background.png` as the page background, full width from the top.
  Convert it to `.webp`. Under it, use the page colour `#f6ebf6`.
- **Dark, and PC in both modes:** the drawn sky, an SVG. Copy `scene` from `tools/mockup.cjs`:
  - a sky gradient: dark `#120c2e → #2a1a55 → #4b2a73 → #7a3f78`; light `#cdbfea → #e3cfe6 → #f6d5c4 → #fbe6cf`
  - small white stars (dark only)
  - a warm sun glow on the right
  - two purple mountain layers on the right: dark `#3a2463` and `#2b1a4d`; light `#b9a3d9` and `#9f86c9`
  - fireworks
  - the lantern branch in the top-left corner
  - a fade into the page colour at the bottom
- On PC, stretch only the mountains and the sun to the width. Never stretch the fireworks or the lanterns.
  On PC, put the fireworks between the date button and the round buttons, so they never sit behind a button.
- Lanterns: the owner's picture has orange-red paper lanterns hanging from a branch with pink blossoms, in the top-left corner. Keep them, as in the picture.
  They sit behind the avatar. They must never cover the avatar or the date button.

## Fireworks

- Use `tools/firework.cjs`. It draws tapered streaks that fade in from the centre and droop a little at the tips, small sparks, and a soft glow. Port it to a small SVG component (for example `<Firework size seed color tip />`).
- **Don't use the old "star with straight lines" drawing.** The owner said it doesn't look real.
- Colours (main colour, tip colour):
  - gold, light: `#f6a623`, `#e07b12`. Light mode needs the deeper tips, so they show on pale cards.
  - gold, dark: `#ffbf4a`, `#fff4cf`
  - pink, light: `#ef6fa8`, `#d94d8f`
  - pink, dark: `#ff8cc0`, `#ffe3f0`
  - on purple buttons: `#ffd36b`, `#fff6dc`
- Fireworks never cover text, and they don't move: no animation. They are static, like the mockup.

## Home: card by card (match `mockups/home-*.webp`)

**Money card (front card only)**
- The money gradient, with a sunset and mountains art layer at the bottom of the card. This is `cardArt` in the script: a warm glow and two mountain layers, light `#4a2c86` / `#3b2170` and dark `#2a1850` / `#1d1040`.
- **Phone:** the greeting goes inside the card, in three lines, in gold `#ffd77a` with a soft dark shadow. It sits between the top row and the ring, tilted about −7°.
  To make room, **the money card is 54 px taller in this theme on phone.** This is the one layout change, and it is only for this theme.
  Check on 360 and 390 wide, with long amounts (like $12,345.67): the greeting must not touch "Dec 1 – 28", the amount or the ring.
- **PC:** the greeting goes in the sky, on one line, right of the "December spending" title. Light uses `#b9781a`; dark uses `#ffd77a`.
  If there isn't room before the By category card, it shrinks to fit, and it never overlaps.
- **The year is not fixed.** In December, show next year. From 1 to 4 January, show this year.
- A small glowing sky lantern: on phone, right of "Spent"; on PC, at the top middle of the card.
- The gift icon, with two small firs, sits on the card's bottom-right corner and stands out past the edge. It may touch the corner of the "Left" box, but never its amount.

**Today card:** a firework on each side of the "Nothing logged today" message. The hills-with-firs strip runs along the bottom.
When the card has rows, keep only the strip, and keep the fireworks out of the rows.

**By category:**
- Phone: one big gold firework on each side of the donut, in the empty space beside it.
- PC: one firework right of the title, and one right of "Total".

**Top titles:** the inner cards use the lilac colour (see the table). There is no other decoration.

**Daily spending:** a soft sun and mountains behind the chart, at the bottom right, at 60% opacity. The line and the tooltip must stay easy to read.

**Big Add expense button (phone):** the purple gradient and a "+" sign. There is a small firework left and right of the label.
On PC, the top-bar Add expense button gets the purple gradient, but no fireworks, because it is too small.

**Bottom menu (phone):** the cream bar. The selected tab is purple.

## Checks before you say it is done

- Light and dark, on phone at 360 and 390 wide, and on PC at 1280, 1440 and 1920 wide: compare with the mockups.
- No decoration covers text, an amount, a button, an icon or a chart. Check with long amounts and with masked amounts ("$****").
- Other themes look the same as before. In particular, Color · Blue must look exactly like today.
- The theme turns on by itself on 29 Dec (when seasonal themes are on), and Christmas shows until 28 Dec.
- `npm run typecheck`, `npm run build`, and every browser test (`tests/e2e/*.cjs`) pass, because a theme changes the whole app.
  Add New Year checks to `tests/e2e/theme.cjs`, like the Forest checks.
- No console errors. For example, watch for duplicate React keys: give each decoration its own key.

## Questions for the owner (ask, don't guess)

- Bigger pictures from ChatGPT would make it sharper. These are needed:
  - the light background at phone size, at least 1170 × 2532
  - a wide PC background, about 2560 × 1440
  - a dark (night) background
  Until they come, use `background.png` (light, phone) and the drawn SVG sky (dark, and PC).
- Should the hanging lanterns stay? The owner's picture has them, but they look a little like Lunar New Year, and `themes.md` leaves Lunar New Year out. For now they are kept, because the owner chose this picture.
