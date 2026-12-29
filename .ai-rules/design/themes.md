# Themes & Color — plan (owner decisions, 2026-12-25)

This file is the single source of truth for app themes. Read it before any theme work.
Nothing here is built yet unless the status table says so. Do not change a decision
without asking the owner.

## The 6 themes

| # | Theme | When it shows | Colors |
|---|---|---|---|
| 1 | **Color** (today's look, **default: Blue**) | Any day | The user picks one of 3: **Blue** (today's app), **Violet**, **Plum** |
| 2 | **Forest** | Any day | Its own green colors only |
| 3 | **Christmas** | 15 – 28 Dec | Its own colors only |
| 4 | **New Year** | 29 Dec – 4 Jan | Its own colors only |
| 5 | **Valentine** | 4 – 17 Feb | Its own colors only |
| 6 | **Thingyan** (water festival) | 3 – 20 Apr | Its own colors only |

- Only the **Color** theme lets the user choose a color (Blue, Violet, Plum). The other
  5 themes always use their own colors; the color picker is hidden or disabled for them
  ("not yet" — may come later, do not build it now).
- Lunar (Chinese) New Year is **not** included. Do not add it.
- Blue is **not** removed: it is the Blue color of the Color theme.

### Color theme colors (from the preview `themes/color-blue-violet-plum.png`)

| Color | Main / buttons | Money card gradient | Cards behind |
|---|---|---|---|
| Blue | `#1b2bff` (today) | `#4fb6ff → #2b62ff → #1426f5` (today) | `#1220c9`, `#0a147a` |
| Violet | `#6a3df0` | `#9b7bff → #6a3df0 → #4b1fc8` | `#4318b0`, `#2a0e75` |
| Plum | `#8e2f8f` | `#d9558f → #9a2f8e → #5a1d66` | `#4f1a5a`, `#32133f` |

Matching light tints: Blue `#eef0ff`, Violet `#f0ebff`, Plum `#f7e9f4` (highlight);
avatars Blue `#d9dbff`, Violet `#e6ddff`, Plum `#f1dcee`. Dark-mode values still to design.

## Seasonal switching

- Each festival theme shows from **10 days before** its day until **3 days after**
  (Thingyan: 13–16 Apr water days, Myanmar New Year 17 Apr, so 3 – 20 Apr).
- When two windows overlap, the festival whose day is **closer** wins; on a tie, the
  **upcoming** one. Example: Christmas and New Year overlap 22 – 28 Dec → Christmas until
  28 Dec, New Year from 29 Dec.
- Setting **Seasonal themes (On/Off)**. On: the festival theme replaces the user's theme
  on its days, then the user's own theme comes back. Off: never switch by itself.
- The user can also pick any festival theme by hand at any time.
- Thingyan dates can move a day between years: keep a per-year date table (10 years).

## Default theme

- New users start on the **Color** theme with **Blue** (today's look). Owner decision, 2026-12-25.

## Where the user changes it

Me → Settings → **Themes & Color**:
- Theme cards for the 6 themes (festival cards show their dates).
- Color: 3 circles (Blue, Violet, Plum), only active when the Color theme is chosen.
- **Seasonal themes** On/Off.
- **Animations** On/Off (snow, fireworks …). Also off when the phone asks for reduced motion.

Saved in Firebase at `preferences/appearance` = `{ theme, color, seasonal, animations }`,
and also in the browser so the app opens in the right theme with no flash of blue.
The phone status-bar color follows the theme.

## Design rules (owner feedback)

- **Do not change the current layout.** Themes change colors and add decoration only.
  The job is to make the current layout look as beautiful as the owner's sample
  (`themes/owner-sample-5-themes.webp`).
- Each festival theme colors the money card, buttons, links, nav, dots, highlights and
  the limit ring in its own palette (as in the sample).
- Decoration lives in a **scene at the top** (behind the title and the top of the money
  card). It must never cover text, amounts or buttons, and never take taps.
- Cards below stay solid white (dark: solid dark). No see-through cards.
- Not too busy: no cartoon characters, nothing over buttons or lists. A bank app sample
  the owner showed was rejected for being "too much, user can't see clearly".
- Owner rejected my earlier hand-drawn mockups as not beautiful. Use good artwork.
- Mockups go **one theme at a time**, each approved before building.
- Dark mode needs its own version of each theme (e.g. Forest at night).

## Artwork

- Owner cannot supply images yet.
- Use **Fluent Emoji (flat)** by Microsoft, MIT license: npm `@iconify-json/fluent-emoji-flat`
  (v1.2.6 used). 3,174 color icons (trees, leaves, butterfly, Christmas tree, fireworks,
  hearts, flowers …). Scenes (sky, hills, skyline) are simple layered SVG shapes.
- Keep the license notice when the icons ship in the app.

## Status

| Theme | Mockup | Owner OK | Built |
|---|---|---|---|
| Color (Blue / Violet / Plum) | `themes/color-blue-violet-plum.png` | Yes (colors) | Blue: yes (TASK-034, unchanged look). Violet, Plum: no ("Coming soon") |
| Forest | "Glass" style, every page light + dark in `themes/forest/glass/` (guide `themes/forest/IMPLEMENT.md`) | Yes (2026-12-28) | Yes (2026-12-28, branch `new-ui`): every page, light and dark; owner check on phone and PC still open |
| Christmas | Home light + dark in `themes/christmas/` | Home: yes ("perfect", light and dark) | Yes (TASK-034, branch `theme-build`): every page, light and dark |
| New Year | Home light + dark, phone and PC, in `themes/newyear/mockups/` (from the owner's ChatGPT picture; guide `themes/newyear/IMPLEMENT.md`) | Design picture: yes (2026-12-28). Other pages: owner said to build them without more drawings | Yes (2026-12-28, branch `new-ui`): light is daytime (no fireworks), dark has fireworks, one sun, no lanterns; owner check on phone and PC still open |
| Valentine | not yet | — | No ("Coming soon" card) |
| Thingyan | not yet | — | No ("Coming soon" card; day table in `src/theme/appearance.ts`, to check each year) |

### Forest mockup notes (to carry into the build)

> **Open choice: Forest background (owner, 2026-12-27).** A second background is saved as a
> **temporary candidate**: the owner's "big tree" photo (looks like a rain tree), light = shady deep
> green with soft sunbeams from the top right, dark = the same photo at night; both looks approved.
> Files in `forest/tree-photo/`: `tree-source.png` (the photo as the owner sent it, saved at the
> owner's request), `tree-bg-light.png` and `tree-bg-dark.png` (the approved backgrounds, rebuilt by
> `make-tree-bg.py`), `home-tree.png` and `home-tree-dark.png` (Home on them, as shown 2026-12-27). On the photo, the page title, its note and the month
> pill get a frosted strip in light mode. **Before Forest is final, show the owner every Forest page
> twice, on the painted fir forest and on the tree photo, side by side, light and dark; the owner
> chooses again.** Until then the pages below stay on the painted fir forest.

> **Third candidate: deep forest from the owner's photos (2026-12-27/28), saved as temporary.** Files in
> `forest/deep-photo/`. Background: the owner's waterfall-jungle photo as the base, the canopy of their
> temple-ruins forest photo across the top, graded with the golden low sun of their park photo (sunbeams
> from the top right); dark = the same scene by night (`deep-bg-light.png`, `deep-bg-dark.png`, rebuilt by
> `make-deep-bg.py` from the uploads). Cards: no moss strips; instead a small, whole clover cut-out in an
> empty bottom corner of a card (`plant-clover*.png`, placed by `plants.js`): sharp edges, no blur or shade,
> set a little in from the card edge so nothing is cut; never over text, numbers, charts, boxes or rows.
> The money card and Today's list have no free corner, so no plant there (open question). Home on it:
> `home-overview.png`, close-up `home-plants-closeup.png`. **The clover cut-outs come from a reference photo
> the owner sent that may be a stock photo; its rights are not confirmed. Do not ship them in the app until
> the owner confirms, else cut plants from the owner's own photos.** This candidate joins the final
> side-by-side choice above.

> **Chosen style: Forest "glass" (owner, 2026-12-28). This is the Forest theme for light and dark from now on;
> the earlier candidates above are kept only for reference.** Files in `forest/glass/`.
> - **Light background:** the owner's misty fir valley at sunrise (sun and hills at the top, fog and firs
>   below), cut to a phone screen; only the very bottom fades into the bar colour (`glass-bg-light.png`).
> - **Dark background:** the owner's moonlit forest stream, lifted so the whole moon sits right of the page
>   title, above the money card; about 45 still fireflies painted in (no animation), smaller and dimmer far
>   away, bigger near the stream (`glass-bg-dark.png`). Both are rebuilt by `make-glass-bg.py`.
> - **Cards:** frosted glass (see-through, blurred, a thin bright rim). Light: white-cream glass, dark words.
>   Dark: dark green glass, light words.
> - **Money card:** moss green (chosen 2026-12-28, replaces the temporary sunlight gold, which did not
>   match the photos): light `linear-gradient(135deg,#6b8f5c,#4f7445 55%,#3a5a34)`, cards behind `#3f6038`,
>   `#2f4a2a`; dark `linear-gradient(135deg,#4d6e45,#3b5a36 55%,#2b4428)`, cards behind `#2b4428`, `#1f331d`.
>   White text, thin rim and a soft shine on top. Home mockup: newbg `mk-glass.cjs` with this V.
> - **Fir branches:** full-colour fir sprays with brown stems and small pine cones in card corners, running
>   off the card edge; each one shrinks until it clears every word, number, chart and box, else it is left
>   out (`fir-branches.js`). Dimmed in dark mode.
> - **Add expense:** glossy green button with a light shine, floating on its own above the menu bar.
> - **Menu bar:** a floating frosted bar, round at all corners, set in from the sides and the bottom.
> - **Chart colours:** softer pink, sage, honey and coral.
> - Backgrounds are final, and the owner confirmed the photo rights for both light and dark (2026-12-28).
> - Home: `home-overview.png`, `home-dark-overview.png` (+ single screens). Mockups: `mockup.cjs`,
>   `mockup-dark.cjs`.
> - History, Compare, Me, Category (approved 2026-12-28): `<page>-overview.png` (light screens, then dark)
>   and the single screens; made by `page.cjs <route> <light|dark> <name> <outdir>`. Other details: selected
>   pills and segments in theme green; section titles and notes that sit on the photo get a small frosted
>   chip; History's swipe rows are clear so the list is one even glass card (the swipe actions stay hidden
>   until a swipe); very tall cards get a little more tint because the browser drops the blur on them.
> - Login (approved 2026-12-28): `login-overview.png`. No boxes behind the title and the small text; a
>   soft fog band in the photo behind them instead (light cream .8, dark `#0a130f` .72, fading at top and
>   bottom). The moss card in front, the two sample cards behind it frosted glass. "Continue with Google"
>   is the glossy green button.
> - Popups and detail pages (approved 2026-12-28): `popups-overview-1.png`, `popups-overview-2.png`,
>   `detail-pages-overview.png` (+ single `pop-*` and `pg-*` screens). Add expense, Currencies, Spending
>   limits, Keyboard shortcuts, Add month, month picker, Income, Themes & Color. `page.cjs` takes a 5th
>   argument, the texts to tap first (split by `>`), to open a popup. Rules: the popup sheet is glass too
>   (never plain white) and sits above the menu bar; boxes inside glass have no fill, only a thin line;
>   big filled buttons are glossy green like Add expense; selected chips and segments get a small gloss;
>   other chips, round icon buttons and outline buttons are frosted; Income's summary card is deep forest
>   green with white text; scroll fades in the old card colour are dropped. Not covered yet: the edit
>   expense popup, Add to home screen, Compare's Filter.
> - **Both background photos came from the owner, who confirmed on 2026-12-28 that they may be used (final for light and dark).**
> - **Dark on phones (owner, 2026-12-28):** the money card must never cover the moon. The photo follows the screen width only and moves up so the moon's centre stays about 108px from the top, between the top buttons and the money card; above 430px wide the photo stops growing (the night colour fills the sides).
> - **Light photo, bigger version (owner, 2026-12-28):** the 1344×756 light photo looked blurry on phones, so the app now uses the owner's 2688×1512 version (`glass/originals/forest-light-original-large.jpeg`), never enlarged: phone slice 699×1512, PC 1920×1080 (see the end of `make-glass-bg.py`).

Home was redone on 2026-12-26 after the owner rejected the first, cartoon-style version
(mint sky, hills, meadow with flowers). The owner wants a calm, natural, painted deep forest:
misty deep-green firs, **not cartoon-like, not teal**. Files in `themes/forest/`:
`gen-forest.cjs` (background PNGs), `gen-deco.cjs` (bird/owl PNGs), `forest-moss.js` (corner moss),
`mockup.cjs` / `mockup-dark.cjs` (Home screenshots), `home*.png`.

- **Background:** a painted photo-like misty fir forest covers the whole page behind the cards
  (`forest-bg-light.png`: foggy daylight; `forest-bg-dark.png`: a night corridor of firs).
  No animation (owner decision).
- **Light tokens:** main `#1f5a3c`, links `#1d5638`, tint `#e3ece6`, title `#13281b`;
  money card `#2f6c4a → #1b4732 → #0e2a1d`.
- **Dark tokens:** main `#2e7a52`, links `#8cc9a3`, tint `#17281e`, title `#e6efe8`,
  cards `rgba(12,22,16,.95)`, border `#213328`; money card `#2c6a48 → #18412d → #0c2519`,
  behind `#10301f`, `#091d13`. The "Left" amount on the white box stays dark green (`#1b4732`).
- **Top of the page (light):** a far flock of small birds and two muted brown butterflies in the
  empty space right of the title (`forest-deco-top.png`).
- **Moon (dark):** a small cream 🌙 crescent just past the money card's top-right corner (not
  touching it), with a soft glow, faint rays falling down-left and a gentle sheen on the card's
  top-right. Never over text.
- **By category card, top right:** a dead branch with two songbirds and butterflies (light) or two
  owls with glowing amber eyes and dim fireflies (dark) (`forest-deco-card*.png`).
- **Corner moss:** low cushion moss (like the owner's moss photos: many small star-shaped tufts,
  deep green, a few dew drops) in **one bottom corner per card**, the corner with more empty space
  (random when both are free). Tallest at the corner, fading out toward the middle; its height
  follows the free space, so it never covers text, numbers or icons. Not a full line along the
  bottom. Light: a small ladybug on the moss or an orange-brown butterfly just above it.
  Dark: a firefly or two. The money card stack gets no moss.
- **Tried and rejected inside the cards** (do not bring back): grass tufts, coconut palms, neat
  flower vines, painted clematis/jessamine/hydrangea vines, wild vines, orchids (corner and
  hanging), a pine branch with cones, ferns with mushrooms, tall meadow grass along the whole bottom.
- **Other pages** (script `forest/page.cjs <route> <light|dark> <name>`): same background, colors and
  corner moss. Selected pills (Month, All) in theme green (`#1f5a3c` light, `#2e7a52` dark) instead of
  black or white. Small hint text that sits straight on the forest (e.g. "Swipe a row left…") is pale
  with a soft shadow so it stays readable. Dark cards are fully solid (`#0c1610`), or the swipe
  actions show through History rows. The far flock only goes where the space right of the title is
  empty (not on History: the buttons are there). The last list card gets a little extra room at the
  bottom for the moss (like the Christmas garland). **Dark: many fireflies** among the trees behind
  the cards (owner asked for more), up to four over the moss on wide cards.
- **History:** approved 2026-12-26 (light and dark).
- **Compare:** approved 2026-12-26 (light and dark). The category cards get **no moss** (owner: not on
  each category card); instead a small forest bug in an empty spot (`forest/forest-bugs.js`): ladybug,
  green beetle, butterfly, moth, dragonfly, caterpillar, snail, ant; at night fireflies and a pale moth.
  Each card's bug goes to a **different random place** (a 3 × 3 grid of zones, not reusing the zones of
  the cards just before), never over text, numbers or bars; about 7 cards in 10 get one. The summary
  card keeps its corner moss. "By category" and its note get the frosted strip in light mode.
- **Me:** approved 2026-12-26 (light and dark). **No moss** on any card (owner: "Some birds and insect. Not
  grass."). Small songbirds perch on the top edge of every other card (one or two; at night an owl with
  glowing eyes), only where nothing is above it (`forestBirds` in `forest/forest-bugs.js`), plus one
  small bug inside the cards as on Compare. The Themes & Color row reads "Forest" with green dots.
  Mockup: `node page.cjs /settings <light|dark> me critters`.
- **Category:** approved 2026-12-26 (light and dark), shown with Dining Out in November (the test data has
  only one title per category in December). Birds and bugs as on Me, no moss; a bird only where the gap
  above a card is big enough. Category icon tiles and bars keep the category's own color for now.
  Mockup: `node page.cjs '/spending/Dining%20Out?from=2026-11&to=2026-11&cur=USD' <light|dark> category critters`.
- **Still to fix in the build:** Add expense shadow is blue; the Groceries icon tile is purple;
  the green chart color must not clash with the theme green; hard-coded blues must use theme colors.

### Christmas mockup notes

- Round 1 green: too close to Forest. Round 2 all red: "too much red". Round 3 icy blue with
  icicles on the card: owner disliked the blue and the icicles were "not realistic".
- Round 4 follows owner reference cards (elegant Christmas greeting cards, ideas
  only): **cream background, burgundy, gold ornaments, pine branches in the corners**.
  Green appears only as real pine needles, never as a theme color.
- Scene: cream `#f6efe2 → #faf7f1`; pine branches (needles `#173d22`–`#3b7a45`) in the top-left
  and top-right corners, red berry clusters, hanging gold and burgundy baubles on thin gold
  strings at the right of the title, small gold sparkles. Title area stays clear.
- Round 5 = round 4 top part unchanged + snow scene in the By category card.
- Round 6 (current) = round 5 + string lights and jingle bells in the By category card's top-right corner.
- Title `#3a0f17`, subtitle `#6b4a3a`. Page `#faf7f1`. Month button solid white.
- Money card burgundy `#b3243a → #8e1b2c → #5a0f1c`, cards behind `#6e1422`, `#470b15`, with a
  thin **gold inner border** (`rgba(233,200,128,.6)`). No icicles.
- **By category card** (owner idea from a snowy Christmas flyer): a snow scene along the card's
  bottom: soft snow-blue fade (`#eef3f7 → #e7eef4`), two snow drifts, snowy fir trees (layered
  dark greens with white snow and pale blue shade on each layer) at the bottom-right and one
  small tree at the left, a few snowflakes. The card gets extra bottom space so nothing covers
  the legend or the total. Owner: "don't remove anything in the top part" (round 4 top kept).
- **By category card, top-right corner** (owner request): a string of small lights sagging from
  the middle of the top edge to the right edge (red `#ff4d5e`, gold `#ffd166`, warm `#ffe39a`
  bulbs with a soft glow), and two gold jingle bells tied with a red bow and holly leaves in the
  corner. Kept above the chart and right of the title; no taps. When built, the lights can
  twinkle slowly (Animations setting).
- Burgundy accent `#8e1b2c` (tint `#f8e9ea`): Add expense, nav, dots, links, avatar letter.
- To fix in the build: over-limit ring and "over" pill should be gold on the burgundy card;
  chart has several reds (pick non-red colors in Christmas); Add expense shadow still purple;
  bottom bar background should be cream.
- After the owner approves Home, design **every page** for this theme (see "Pages per theme").

- **Dark (Christmas night):** background `#24100f → #170b0c → #120a0c`, the same pine branches,
  berries and baubles, brighter gold sparkles. Title `#f7e9d6`, subtitle `#c9a98f`. Tokens: main
  `#b8243a`, links and nav **gold** `#e8c170`, tint `#3a1a20`, page `#120a0c`, cards `#1f1416`,
  border `#33242a`. Money card stays burgundy with the gold inner border. Month button
  `#2a1b1f`. Category card snow: fade to `#2c252b`, back drift `#4a434b`, front drift `#d6dbe2`,
  snow shade `#9aa5b1`; light wire `#7a6652`. "Left" amount stays burgundy on the white box.

### Christmas History (light and dark), approved

- Top: cream scene, pine branches in both corners with berries, a small red bow on the top-left
  branch, and **classic gold bells with a red bow and holly** hanging between the title and the
  buttons (idea from an owner reference image), plus a red and a gold bauble.
- "Spent in …" card: burgundy with the gold inner border (same as Home). Selected "Month" tab
  and "All" chip: burgundy. Swipe hint arrow: burgundy.
- Middle rows: **random** pale snowflakes (`#a7bacd`, sizes 10–22px) and small holly sprigs, on
  about half the rows and some date rows, at random spots, only in the gap between the name (or
  date) and the amount. Rows with a small gap get none. Decoration sits inside the sliding row so
  it never covers Delete / Don't count. In the app: random per row but stable (seeded by the
  row id), not reshuffled on every render.
- End of the list: a pine garland with red berries and small gold and red baubles across the
  bottom of the last list card.
- Files: `christmas/history.png`, `history-middle.png`, `history-end.png`,
  `history-overview.png`, script `mockup-history.cjs`.
- **Dark, approved:** same decoration on the dark wine background (`#24100f → #120a0c`), cards
  `#1f1416`, title cream `#f7e9d6`. Selected "Month" tab and "All" chip burgundy `#b8243a` with
  white text and a white dot (the app's default makes them white in dark). Nav and links gold
  `#e8c170`. Snowflakes lighter `#9fb3c8`. Files: `history-dark.png`, `history-dark-middle.png`,
  `history-dark-end.png`, `history-dark-overview.png`, script `mockup-history-dark.cjs`.

### Christmas Compare (light and dark), approved

- Top: cream scene, pine branches in both corners, small red bow top-left, a gold and a red
  bauble in the gap between the title and the buttons.
- Selected currency button: burgundy. Newest month (bars, dot, label): burgundy.
- **Month colors when many months are chosen** (Compare allows up to 12). Today the app uses a
  fixed list `MONTH_COLORS` in `src/pages/Compare/index.tsx` for older months; each theme needs
  its own list. Christmas, newest first: burgundy `#8e1b2c` (newest), gold `#c9a227`, pine
  `#2f6b3f`, icy blue `#5f7f9e`, rose `#d26a7e`, copper `#b8692a`, plum `#7d3f8f`, olive
  `#7f8f2f`, cocoa `#7a5440`, dark teal `#2f7f78`, dark rose `#a8385a`, silver `#8b9099`.
  The first five carry the Christmas look; the rest stay distinct but muted.
- Totals table: small gold bells with a red bow and holly in the gap between "Saved of income
  (total)" and the percent (measured, never over numbers).
- Category cards: random snowflakes and holly sprigs in some cards, in the gap between the
  name and the "Total". A pine garland at the bottom of the last card.
- Files: `compare.png` (5 months), `compare-middle.png`, `compare-end.png`,
  `compare-overview.png`, `compare-2-months.png`, script `mockup-compare.cjs`.
- **Dark, approved:** dark wine background, cream title, selected currency burgundy `#b8243a`,
  nav gold. The newest month is **bright burgundy `#e0566b`** (bars, dot, label), not the gold
  link color, so it never clashes with the gold second month. Dark month colors, newest first:
  `#e0566b`, gold `#d9b54a`, pine `#4f9a62`, icy blue `#8aa6c4`, rose `#e48a9b`, copper
  `#d08548`, plum `#a66bb8`, olive `#a3b24f`, cocoa `#a07a62`, teal `#4fa69e`, dark rose
  `#cf5f80`, silver `#a9aeb7`. Files: `compare-dark.png`, `compare-dark-middle.png`,
  `compare-dark-end.png`, `compare-dark-overview.png`, script `mockup-compare-dark.cjs`.

### Christmas Me (light and dark), approved

- Top: same cream scene as Home, with the gold bells, red bow and baubles in the gap between
  the "Me" title and the buttons.
- **Snow on card tops:** soft, bumpy snow with a blue-grey shadow and a few short, thin,
  see-through icicles. It runs **only from the middle of the top edge to the right corner**
  (the owner asked for this, not the whole top), and only on the profile card and the Look
  card. It never covers text.
- Profile photo: a small Santa hat; the photo circle gets a light pink fill so it shows on
  the white card.
- New row **"Themes & Color"** as the first row of the Look card, showing the active theme
  name with two small color dots. It opens the Themes & Color page (needs its own mockup).
- Selected "Auto" button: burgundy. Random snowflakes and holly in about one row in three,
  in the gap between the label and the value. Pine garland at the bottom of the App card.
- Files: `me.png`, `me-end.png`, `me-overview.png`, script `mockup-me.cjs`.
- **Dark, approved:** wine background, cream title, Santa hat kept, photo circle `#3a1a20`
  with a gold letter, "Auto" burgundy `#b8243a`, nav gold. The snow is a little dimmer
  (moonlit, `#f4f6f9 → #c4d0dc`) with a darker shadow so it stands out on dark cards.
  Files: `me-dark.png`, `me-dark-end.png`, `me-dark-overview.png`, script `mockup-me-dark.cjs`.

### Christmas snow on card tops (all pages), approved

- The owner asked for the Me page snow on Home, History and Compare too, light and dark.
- Same look everywhere: soft, bumpy snow with a shadow and a few short, thin, see-through
  icicles, **only from the middle of the card's top edge to the right corner**.
- Cards with snow:
  - Home: the big money card ("US Dollar"), the "Days left" tile, the "Today" card.
  - History: the big "Spent in December" card, the first day card.
  - Compare: the totals table card, the first category card.
  - Me: the profile card, the Look card.
- **Never covers text, amounts or buttons.** The code measures where the first text, icon or
  button starts in the right half of each card, and the snow and icicles stop 3px above it.
  On a card whose text sits close to the top edge, the snow mostly rises above the card and
  has no icicles.
- Light: snow `#ffffff → #dfe8f0`, outline `#b9c8d6`, soft blue-grey shadow. Dark (moonlit):
  `#f4f6f9 → #c4d0dc`, outline `#aebccb`, darker shadow.
- The Home, History and Compare images and scripts in `themes/christmas/` were redrawn with
  the snow (the 2-month Compare image too).

### Christmas Category detail (light and dark), approved

- The page that opens when you tap a category (example: Groceries), in both views, "By title"
  and "All".
- Top: cream scene with pine branches; the gold bells sit in the gap between the back button
  and the eye button.
- "Total spent" card: burgundy money gradient with the gold inner border, white text, the
  selected currency button white with a burgundy letter. Snow on its top (middle to right).
- Selected "By title" / "All" button: burgundy. Snow on top of the list card.
- Random snowflakes and holly in about half the lines, only in the gap between the name and
  the amount.
- **Pine garland:** the same dense garland as the other pages (the owner tried a lighter
  draped swag and did not like it). When the list is short (one title) the garland **moves
  down to the bottom of the screen, just above the nav**, instead of sitting under the short
  card. When the list is long it stays at the bottom of the last card. Only this page does
  this.
- Files: `category.png` (By title), `category-all.png`, `category-all-end.png`,
  `category-overview.png`, script `mockup-category.cjs`.
- **Dark, approved:** wine background, cream title, burgundy money card with the gold border,
  selected view button `#b8243a`, moonlit snow, nav gold. The garland follows the same rule
  (bottom of the screen when the list is short). Files: `category-dark.png`,
  `category-dark-all.png`, `category-dark-all-end.png`, `category-dark-overview.png`, script
  `mockup-category-dark.cjs`.

### Christmas Add expense (light and dark), approved

- The full-screen Add expense panel. Panel background: cream `#faf7f1` (dark `#120a0c`);
  inputs and chips use warm tones (`--panel #f1ebe0`, `--soft #f3ede3`; dark `#2a1b1f`).
- Top: small gold bells, baubles and pine branches in the gap between "Add expense" and the
  close button; the close button gets a solid background so the branches don't show through.
- Amount box: burgundy border, selected currency burgundy, snow on top (middle to right, no
  icicles because "0.00" is close to the top).
- "+ Note" burgundy (dark: gold). Selected category chip burgundy. "Add to …" button burgundy
  (dark `#b8243a`).
- **Snow on both buttons** ("Add to …" and "Done"): from the **left** corner to the middle
  (mirrored, so it balances the cards whose snow is on the right). It stops above the text.
- Snow on top of the day's list card.
- **Small snowflakes** (7–14px, about 30) only in free space: never on text, buttons,
  inputs or cards. The owner asked for them smaller than the first try.
- **No pine garland on this page** (tried a faded one and none; the owner chose none).
- Files: `add-expense.png`, `add-expense-dark.png`, `add-expense-overview.png`, script
  `mockup-add-expense.cjs` (DARK=1 for dark).

### Christmas Add income (light and dark), approved

- Same look as Add expense: cream / wine panel, small bells and pine at the top, burgundy
  selected currency and "Add income" button, "+ Note" burgundy (dark: gold), small snowflakes
  in free space only, no garland.
- Snow: amount box from the middle to the right; "Add income" and "Done" buttons from the
  left to the middle.
- **Amount box border stays green** (income meaning) but uses pine green `#2f6b3f`
  (dark `#4f9a62`) so it fits Christmas.
- **Snow height also respects the space above a card.** The code measures text and controls
  just above the card (inside the panel) and keeps the snow mounds below them. Example: the
  "Add income" button sits close to "+ Note", so its snow is low and flat.
- Files: `add-income.png`, `add-income-dark.png`, `add-income-overview.png`, script
  `mockup-add-income.cjs` (DARK=1 for dark).

### Christmas Income page (light and dark), approved

- Top: pine branches, bauble and bells between the "Income" title and the eye button (never over the title).
- Top month card: black becomes the burgundy money gradient with the thin gold inner line; white text.
- Month list cards: small snowflakes and holly sprigs at random spots in each row, never touching
  text or amounts. **No pine garland at the end** (the owner asked for none).
- Income amounts stay green (income meaning): pine `#2f6b3f` (dark `#6fbf83`).
- "Add income" button: black becomes burgundy `#8e1b2c` (dark `#b8243a`).
- Snow: top card and first month card from the middle to the right; "Add income" button from the
  left to the middle.
- Dark: same wine colors as the other dark pages; selected nav item gold.
- Files: `income.png`, `income-end.png`, `income-overview.png`, `income-dark.png`,
  `income-dark-end.png`, `income-dark-overview.png`, scripts `mockup-income.cjs`, `mockup-income-dark.cjs`.

### Themes & Color page, Christmas (light and dark), approved

New page (Me → Look → Themes & Color). Same header as other sub-pages: back button and title
"Themes & Color" (the eye and moon buttons are not shown here).

- **Two tabs** under the title: **Themes** and **Color** (owner decision: one page with
  everything was confusing). Selected tab burgundy `#8e1b2c` (dark `#b8243a`).
- **Themes tab:**
  - "Theme" card: 6 theme cards, two per row. Each has a small preview in the theme's colors
    with its icon (palette, pine tree, Christmas tree, fireworks, heart, water drop), the name,
    and "Any day" or the festival dates ("15 – 28 Dec" …).
  - The active theme has a burgundy border, a check mark and a "Now" badge.
  - "Options" card: **Seasonal themes** ("Festival themes turn on by themselves on their days")
    and **Animations** ("Falling snow, fireworks and more"), switches burgundy when on.
- **Color tab:**
  - While a festival theme is on: a card "Christmas is on now — Colors work only with the
    Color theme. Christmas uses its own colors." with a **Use Color theme** button (outline,
    burgundy; dark: gold).
  - "Color" card: **circles, not rectangles** (owner preference) for Blue, Violet, Plum with
    the name under each. The saved color has a check and a ring in its own color.
  - Note under it: "Saved: Blue. It comes back when you use the Color theme."
- Christmas decoration: bells next to the title (not over it), snow caps (middle to right) on
  the Theme card and Options card (Themes tab) and the info card and Color card (Color tab);
  snow stays above the color circles.
- Files: `themes.png`, `themes-end.png`, `themes-color.png`, `themes-overview.png`, and the
  same with `-dark`; scripts `mockup-themes.cjs`, `mockup-themes-dark.cjs` (env `TAB=Color`).

### Christmas Login (light and dark), approved

- Background: cream with a soft gold glow top right and a soft pink glow bottom left
  (dark: wine with a dim wine and dark green glow).
- Top: the small pine, bells and baubles scene; a **Santa hat on the app icon**.
- Sample card stack: burgundy money gradient, back cards `#6e1422` / `#470b15`, thin gold inner
  line on the front card, snow cap from the middle to the right.
- Headline burgundy-dark `#3a0f17` (dark: cream `#f7e9d6`).
- "Continue with Google": black becomes burgundy `#8e1b2c` (dark `#b8243a`); snow on the left.
- **Snowy ground in the empty space** above the button (owner asked for trees there): a soft
  snow hill that fades out at the bottom, two decorated Christmas trees, five pine trees,
  three gifts and a small snowman (Fluent Emoji). It sits between the text and the button and
  never covers them. Dark: the snow is dimmer (moonlit).
- Small snowflakes in the free space only. No garland.
- Files: `login.png`, `login-dark.png`, `login-overview.png`, script `mockup-login.cjs` (DARK=1).

### Christmas Title page (light and dark), approved

The page that opens when you tap a title in a category's "By title" list
(route `/spending/:category/title`).

- Same as the Category detail page: top scene, burgundy "Total spent" card with the gold inner
  line, snow caps on the total card and the list card, random snowflakes and holly in the rows.
- **No pine garland** under the list (the owner asked for none).
- **Snowy hills at the very bottom** of the page, under the last card (owner request): two
  layers of soft snow hills that fade out at the bottom, nine snow-covered pine trees of
  different sizes and a few falling snow dots. Drawn in SVG (not emoji). Dark: dimmer snow.
- Files: `title.png`, `title-end.png`, `title-overview.png`, `title-dark.png`,
  `title-dark-end.png`, `title-dark-overview.png`, scripts `mockup-title.cjs`,
  `mockup-title-dark.cjs`.

### Christmas Spending limits and Currencies boxes (light and dark), approved

The two boxes that slide up from the Me page. Shown over the Christmas Me page.

- Box background cream `#faf7f1` (dark `#1f1416`); small bells, baubles and pine between the
  title and the close button (as on Add expense); title burgundy-dark (dark: cream).
- Grey boxes inside take the warm tint `#f3ede3` (dark `#2a1b1f`).
- Spending limits: snow cap (middle to right) on the "Show on Home" card; its switch is
  burgundy when on (`#8e1b2c`, dark `#b8243a`).
- Currencies: snow cap on the first currency (US Dollar) card; arrows and remove buttons as is.
- Small snowflakes in free space only. No garland.
- Files: `limits.png`, `limits-dark.png`, `limits-overview.png`, `currencies.png`,
  `currencies-dark.png`, `currencies-overview.png`, scripts `mockup-sheets.cjs`,
  `mockup-sheets-dark.cjs` (env `SHEET=limits` or `SHEET=currencies`).

## Pages per theme (owner request)

After the owner approves a theme's Home, make a mockup of every page, light and dark, and save
each page as its own file in `.ai-rules/design/themes/<theme>/`: `<page>.png`,
`<page>-scrolled.png` where the page is long, `<page>-dark.png`, plus a side-by-side
`<page>-overview.png`. Pages: home, history, compare, me, add-expense, login, category, title.
Scripts: `mockup.cjs` (light) and `mockup-dark.cjs` (dark) in the same folder.

| Theme | Saved pages |
|---|---|
| Forest | home (light, dark), history (light, dark), compare (light, dark), me (light, dark), category (light, dark) |
| Christmas | home (light, dark), history (light, dark), compare (light, dark), me (light, dark), category (light, dark), add expense (light, dark), add income (light, dark), income page (light, dark), themes & color (light, dark), login (light, dark), title page (light, dark), spending limits box (light, dark), currencies box (light, dark) |

## Build order (after the owner approves the mockups)

1. Base: theme and color system in `src/index.css` (theme × color × light/dark), replace
   hard-coded blues, Themes & Color page, saving, seasonal dates, no-flash start.
2. Color theme (Blue / Violet / Plum) and Forest.
3. Festival themes one by one, in date order of the next event.
4. Tests: `tests/e2e/theme.cjs` (switching, saving, reload, seasonal dates and overlaps,
   animations off, contrast); run all tests (app-wide change).
