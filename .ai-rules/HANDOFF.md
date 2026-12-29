# Handoff - `daily-expense`

This file is the **session log**. It is updated at the end of every working session by the human.

When starting a new session, the AI must read this file first to understand the current state of the project before doing or suggesting anything.

---

## How to Use This File

**At the end of every session, the human updates:**
1. What was completed today
2. What is the next thing to do
3. Any loose ends, warnings, or things to be careful about
4. Which task is active (reference TASKS.md)

**At the start of every session, the AI must:**
1. Read this file completely
2. Read `TASKS.md` to understand the active task
3. Summarize its understanding back to the human before proposing anything
4. Ask if the plan is still valid before starting

---

## Current State

**Last updated:** 2026-12-29
**Active task:** TASK-033 Themes: build the Forest theme in the app (work on `new-ui`)

**Forest theme, 2026-12-29: redone with the owner's painted banner (Session Log row 85, DECISIONS "Forest theme: redone with a painted banner"). The glass decisions below are out of date.**

**Forest theme: final decisions (2026-12-28, owner approved; replaced 2026-12-29):**
- Style: the "glass" style. Mockups are in `.ai-rules/design/themes/forest/glass/`; the build guide is `.ai-rules/design/themes/forest/IMPLEMENT.md`.
- **Money card: moss green, final** (light `#6b8f5c → #3a5a34`, dark `#4d6e45 → #2b4428`; exact values are in the guide). The sunlight gold is rejected. Older log rows that say "money card colour is temporary" are out of date.
- Background photos (light and dark): final, and the owner confirmed they may be used. The originals are in `glass/originals/`.
- Login page: designed (`glass/login-overview.png`).
- Compare month colours (up to 12 months): chosen; the list is in the guide.
- Screens with no mockup (edit expense, Add to home screen, Compare Filter, month buttons, the Themes page Forest card, PC layout): rules are decided in the guide, under "Screens with no mockup".
- **Built 2026-12-28 on `new-ui`** (owner OK'd the plan): see the Session Log row 69 and DECISIONS, "Forest theme: how it is built". Next: owner checks Forest on phone and PC, and someone runs `tests/e2e/theme.cjs` and all other tests (the build machine had no test browser, so they were not run).

**Earlier state (2026-12-23):** TASK-023 UI Redesign is done and merged into `main`.

**What was done last session:**
- Worked through the whole redesign task list (`.ai-rules/tasks/tasks-prd-ui-redesign.md`) on `new-ui`, one commit per part: bug fixes, theme (Onest, light/dark/auto), icon rail and phone tabs, the new add expense panel and date picker, dashboard with money cards and SVG charts, History (replaces Expenses), Compare restyle, Income page and income panel, Me page, AI tips placeholder, login, and add to home screen.
- Checked every page in a test browser with fake data at 360, 390, 768 and 1440 px, light and dark: no console errors, nothing wider than the screen.

**Also done after that (owner requests, 2026-12-22):**
- Removed Nivo; fixed the History and Compare pickers that would not open; tested every button on every page
- Light/dark button on the phone top bar
- New app icon (plum SVG, no dark shade) in the nav rail, login, favicon and home-screen icons
- Money cards slide as a stack on PC and phone (swipe on phone)
- Six new categories with PC shortcuts (see `DECISIONS.md`)
- Hidden amounts show stars instead of blur
- "No internet" screen, and the app opens without internet
- Deleted unused old files (old sidebar parts, old logos and backgrounds) and the packages only they used
- Split the app into smaller files so it opens faster and updates download less

- Added `vercel.json` so reloading any page (not only home) works instead of Vercel's 404
- Owner checked the staging preview on phone and PC; `new-ui` was merged into `main` (pull request 14) and deployed to production

**What to do next session:**
1. Pick the next task with the owner (for example TASK-021 AI tips, which first needs a safe way to call the API)
2. Firebase Analytics: owner decided to keep it (2026-12-24)
3. After the merge, install the app from the production link and check the home-screen icon (on the preview link the icon cannot load because Vercel asks for a login)

**Loose ends / warnings:**
- The build is split: each page is its own file (loaded when opened, and all pages preload in the background after the first screen), Firebase is one file and the other libraries another (`vite.config.ts`). Do not split React into its own file: it broke startup ("forwardRef" of undefined)
- Legacy code still exists under `src/legacy/` - treat it as reference only, not as a base
- Port `43177` may already be occupied by another local process during dev checks
- "Hide amounts when app opens" (Me page) is a new preference `preferences/maskOnOpen`. Until it is set once, the app keeps the old behavior (opens the way the eye button was last left)
- Nivo was removed from `package.json` (owner approved). The old chart files in `src/legacy/components/NivoChart/` still import it; they are reference only and not part of the build
- The service worker (`public/sw.js`) is registered from a small script in `index.html` (not `main.tsx`), and is skipped on `localhost`. It saves only the app's own files. If its caching logic changes, bump the `CACHE` name so old copies are removed
- The "No internet" screen uses the browser's online/offline signal. Some phones report "online" on Wi-Fi with no real internet; then Firebase just waits and saves when the connection works
- AI analytics: there is no backend, so calling the Anthropic API from the browser would expose the API key. Decide how to call it safely (for example a small Firebase Cloud Function) before starting TASK-021
- Mobile verification is still unchecked for several tasks (add expense modal, edit expense, dashboard, dark mode, number mask)
---

## Session Log

| # | Date | What was done | Next step |
|---|------|--------------|-----------|
| 1 | _(date)_ | Set up `.ai-rules/` documentation structure | Verify docs against real codebase, start first task |
| 2 | _(date)_ | Updated `AI.md` with real Firebase paths and category implementation details. Synced `PRODUCT_SCOPE.md`, `DECISIONS.md` accordingly | Verify remaining task statuses against real codebase, then pick first task |
| 3 | _(date)_ | Updated Bootstrap -> Tailwind migration plan. Added dark mode as planned feature. Added TASK-005 and TASK-006 | Drop `.ai-rules/` into project, then start next task |
| 4 | _(date)_ | Major scope expansion - added 10 new planned features. Updated `PRODUCT_SCOPE.md`, `DECISIONS.md`, `TASKS.md` | Drop `.ai-rules/` into project. Pick first task to start |
| 5 | 2026-04-03 | Full rewrite decided. Rewrote `TASKS.md` from scratch with 21 tasks across 8 phases in correct build order (foundation -> auth -> expenses -> views -> income -> dashboard -> polish -> AI) | Start TASK-001 next session |
| 6 | 2026-04-03 | Completed TASK-001: archived old app into `src/legacy/`, created clean rewrite baseline, verified Tailwind/Firebase/Vite/Docker setup, and removed unused legacy dependencies | Start TASK-002 and agree navigation style before layout work |
| 7 | 2026-04-03 | Completed TASK-002: built the new responsive app shell with a desktop sidebar, mobile drawer, header action area, and placeholder content panels | Start TASK-003 and wire routing into the new shell |
| 8 | 2026-06-02 | Completed TASK-003: wired all routes in `src/WebRoute.tsx`, created placeholder pages for all 6 routes, added `ProtectedRoute` and `PublicRoute` guards | Start TASK-004 - Login Page |
| 9 | 2026-06-02 | Completed TASK-004 and TASK-005: login page with Google sign-in, sign-out in sidebar, NavLink routing, fixed App.tsx to use WebRoute. Added CLAUDE.md and `/create-prd` `/generate-tasks` `/process-task-list` commands | Start TASK-006 - Add Expense Modal |
| 10 | 2026-06-03 | Completed TASK-008: edit expense via AddExpenseModal — pencil button on each card, form pre-fill, Firebase update (in-place or date-change re-bucket), verified working | Start TASK-009 - Delete Expense |
| 11 | 2026-06-03 | Completed TASK-009: Trash2 delete button on each card, shadcn/ui confirmation Dialog with expense name, Firebase remove() on date-bucketed path, loading lock on dialog | Start TASK-010 - Active/Inactive Toggle |
| 12 | 2026-06-03 | Completed TASK-010: active/inactive toggle (green CircleCheck / grey Circle), Firebase update() on active field, opacity-50 for inactive cards, note field on cards, backfill effect for missing fields (removed after run) | Start TASK-011 - Expense Log View Tabs |
| 13 | 2026-06-04 | Completed TASK-011: Daily/Monthly/Yearly tab switcher with grouped totals and per-category breakdown. Completed TASK-012: date range filter with start/end picker and filtered totals | Start TASK-013 - Category Monthly Totals View |
| 14 | 2026-06-04 | Completed TASK-013: month range selector, Firebase data grouped by category, category totals view defaulting to current full year | Start TASK-014 - Monthly Income Entry |
| 15 | 2026-06-28 | Completed TASK-019: dark mode toggle with ThemeContext, localStorage persistence, Sun/Moon button in header. Eye-comfort color pass on light mode surfaces and Total Spent card | Start TASK-014 - Monthly Income Entry |
| 16 | 2026-06-29 | Completed TASK-015: Monthly Income vs Expense View. Completed TASK-017: Dashboard Page (StatCards, DailyLineChart, Highlights, IncomeBreakdown, RecentExpenses) | Pick next task |
| 17 | 2026-07-12 | Moved the add expense button into the Expenses page (from git log, not logged at the time) | Pick next task |
| 18 | 2026-12-21 | Reviewed the repo and synced docs with the code. Marked TASK-020 done | Start TASK-016 - Month-by-Month Comparison |
| 19 | 2026-12-21 | Completed TASK-016: Compare page (`/compare`) with month chips, up to 6 months, income / spent / money left / per-category rows, and change arrows | Check it on the Vercel preview, then TASK-018 |
| 20 | 2026-12-22 | Planned TASK-023 UI redesign with the owner: PRD, task list, design spec and screen references added under `.ai-rules/`. No code changed | Start TASK-023 with `/process-task-list` (task 1.0 bug fixes first) |
| 21 | 2026-12-22 | Built TASK-023 on `new-ui` (parts 1–12 except the owner check): new theme, shell, add panel, dashboard, History, Compare, Income, Me, login, home-screen install. Tested in a browser with fake data | Owner checks on phone and PC; decide on Nivo removal |
| 22 | 2026-12-22 | Owner requests on `new-ui`: Nivo removed, picker fix, every button tested, phone theme button, new app icon, sliding card stack, six categories, star mask, "No internet" screen, unused files deleted | Owner checks on phone and PC, then merge `new-ui` into `main` |
| 23 | 2026-12-22 | Owner checked the redesign; added `vercel.json` for page reloads; merged `new-ui` into `main`. TASK-023 done | Pick the next task |
| 24 | 2026-12-23 | Owner requests on `new-ui`: Compare page redesign (currency switch, totals table, category cards on phone, table with sticky month header on web), up to 12 months, one month or range in Add month, top bar buttons kept at the top right, light/dark button on every page. Merged into `main` | Pick the next task |
| 25 | 2026-12-23 | Compare totals: Total row, monthly average, share of income saved, category totals sorted by total. Merged into `main` | Pick the next task |
| 26 | 2026-12-23 | Home is the overview for any period: One month / Range picker; another month shows no today items (Spent days, Biggest day, biggest expenses); a range shows totals, Avg a month, Saved and a monthly chart. Compare month names open Home. Merged into `main` | Pick the next task |
| 27 | 2026-12-23 | Phone: swipe the month control on Home and History to go to the next/previous period. Fixed the page getting wider than the phone with a long range on Home (button label, chart labels). Merged into `main` | Pick the next task |
| 28 | 2026-12-23 | Fixed amounts showing while hidden: History "Avg per day" and its tooltip, delete confirm box. Merged into `main` | Pick the next task |
| 29 | 2026-12-23 | Styled tooltips (Tip component, Radix Tooltip) in place of the browser's title box on PC. Also: History arrows now count every quick click. Merged into `main` | Pick the next task |
| 30 | 2026-12-24 | Fixed side menu on PC: icons were not centred and the open page had no highlight (the tooltip wrapper dropped the links' style). Merged into `main` | Pick the next task |
| 31 | 2026-12-24 | Fixed all type errors (`npm run typecheck` is clean). Firebase Analytics stays. Merged into `main` | Pick the next task |
| 32 | 2026-12-24 | PC Add expense: currency switch moved before the amount, so Tab goes Amount → Name. Merged into `main` | Next: plan spending limits (waiting for owner answers) |
| 33 | 2026-12-24 | Spending limits (TASK-024): daily and monthly limit per currency on Me, shown on Home (Today, This month, Safe daily pace) and in History Day / Month views while "Show on Home" is on. Product scope updated. Merged into `main` | Pick the next task |
| 34 | 2026-12-24 | Add expense lists every expense already on the chosen date (follows the date arrows and picker); just-added ones keep ×. Merged into `main` | Pick the next task |
| 35 | 2026-12-24 | Phone: swipe the Add expense date row to change the day. Merged into `main` | Pick the next task |
| 36 | 2026-12-24 | Spending limits per month: set for a month (this month or later carries on until changed; a finished month counts only for itself; earlier months have none). Current limits moved to December 2026. "Change" on Home. Merged into `main` | Pick the next task |
| 37 | 2026-12-24 | Add expense: after two digits past the decimal point, the cursor moves to Name. Merged into `main` | Pick the next task |
| 38 | 2026-12-24 | Add expense: after changing the date (‹ ›, swipe, picker) the cursor goes to Amount. Swipe no longer can swallow a later tap. Merged into `main` | Pick the next task |
| 39 | 2026-12-24 | Add expense calendar: one tap on a day chooses it (no "Use" button). Home, History and Add income unchanged. Merged into `main` | Pick the next task |
| 40 | 2026-12-24 | History: Edit / Leave out / Delete buttons now show on PC windows 768–1023px wide (mouse only); touch tablets and phones keep swipe. Merged into `main` | Pick the next task |
| 41 | 2026-12-24 | "Leave out" renamed to "Don't count" everywhere, new circle-minus / plus icons, bigger light-blue swipe button, and a bottom message with Undo after counting or not counting. Merged into `main` | Pick the next task |
| 42 | 2026-12-24 | Money card redesign: "Spent" label, Income and Left/Over boxes, monthly limit bar inside the card; today's limit and safe pace in the stat tiles; separate limits card removed (Home and History). Merged into `main` | Pick the next task |
| 43 | 2026-12-24 | Docs only: AI.md (all Firebase paths in use, Radix tooltip, the "why" bug-fix exception, no formatter), PRODUCT_SCOPE (limits as they are now), TASKS (TASK-024 updated, TASK-025 added for the polish done this session). Merged into `main` | Pick the next task |
| 44 | 2026-12-25 | Choose currencies (TASK-026): any currency, up to 3, on Me → Currencies; new users asked once; existing users keep $, ៛, Ks; old records read as USD, KHR, MMK. Merged into `main` | Pick the next task |
| 45 | 2026-12-25 | Old legacy code deleted (TASK-027): `src/legacy`, its tsconfig line, and the Bootstrap / legacy rules in the docs. Merged into `main` | Pick the next task |
| 46 | 2026-12-25 | Docs only: the owner checked everything on phone and PC on production; every open verify / owner check step in finished tasks is now ticked in TASKS. Merged into `main` | Pick the next task (TASK-021, AI tips, is the only one left) |
| 47 | 2026-12-25 | Phone hints (TASK-028): History says to swipe and peeks the first row until the user swipes once; Add expense shows "Category · 19", an edge fade and ‹ › buttons on the category strip. Merged into `main` | Owner checks on phone; then the Compare category focus and Home top titles plans |
| 48 | 2026-12-25 | History (phone): the row being swiped or peeking gets a light tint so it is clear which row moves (TASK-029). Merged into `main` | Owner checks on phone; then the Compare category focus and Home top titles plans |
| 49 | 2026-12-25 | Compare: "Filter" button in By category opens wrapped category chips (multi-select, no sideways scroll); the list shows only the chosen ones (TASK-030). Merged into `main` | Owner checks on phone and PC |
| 50 | 2026-12-25 | Browser tests added to the repo in `tests/e2e/` (TASK-031): 19 Playwright scripts, fake Firebase, `npm run test:server`, README with what each checks; rules changed from "no test files". Merged into `main` | Owner checks on phone and PC; then the Home top titles plan |
| 51 | 2026-12-25 | Test README rewritten step by step (setup, run, read results, problems, add a test); lint error fixed by removing the unused `tailwind.config.js` (built CSS identical). Merged into `main` | Owner checks Compare filter; then the Home top titles plan |
| 52 | 2026-12-25 | Home: monthly limit ring on the money card; Top titles row under By category; new category and title spending pages (TASK-032). Tests `ring.cjs`, `titles.cjs` added. Merged into `main` | Owner checks on phone and PC; themes plan next (mockups one at a time) |
| 53 | 2026-12-25 | Themes plan written: `.ai-rules/design/themes.md` (6 themes, colors, dates, rules, status) with reference images and the Forest mockup in `.ai-rules/design/themes/`. Nothing built. Merged into `main` | Ask the default-theme question; next mockup: Christmas |
| 54 | 2026-12-25 | TASK-034 built by a separate agent (branch `theme-build`, merged into `new-ui`): theme base (CSS variables per theme × light/dark; Color · Blue looks exactly as before, checked with before/after screenshots), appearance saved in Firebase `preferences/appearance` and the browser with a start-up script in `index.html` (no flash), seasonal rule in `src/theme/appearance.ts`, Themes & Color page `/settings/themes` (Themes / Color tabs) and its row on Me, Christmas on every page (light and dark). Test `theme.cjs` added; all tests pass. Merged into `main` | Owner checks Christmas on phone and PC; then the Forest mockups (new deep-forest Home waiting for OK) |
| 55 | 2026-12-26 | Forest Home mockup redone (TASK-033): painted misty deep-green fir forest, no cartoon, no animation; birds and butterflies by the title (light), branch with songbirds / owls in By category, 🌙 moon with moonlight on the money card (dark), low moss in the emptier bottom corner of each card with a ladybug or butterfly (light) or fireflies (dark). Saved in `.ai-rules/design/themes/forest/`, notes in `themes.md`. Nothing built | Forest mockups for the rest of the pages, light and dark |
| 56 | 2026-12-26 | Forest History mockup (light and dark) approved: theme-green pills, readable hint text, solid dark cards, moss at the end of the list, more fireflies at night. Generic script `forest/page.cjs` for the other pages | Next Forest page: Compare |
| 57 | 2026-12-26 | Forest Compare mockup (light and dark) approved: forest bugs in random places on the category cards instead of moss (`forest-bugs.js`), frosted strip behind titles on the dark trees (light) | Next Forest page: Me |
| 58 | 2026-12-26 | Forest Me mockup (light and dark) approved: no moss; birds perched on card tops (owls at night) and small bugs inside (`forestBirds`, `page.cjs ... critters`); Themes & Color row shows "Forest" | Next Forest page: Category |
| 59 | 2026-12-26 | Forest Category mockup (light and dark) approved: Dining Out, November; birds and bugs, no moss | Next Forest page: Title |
| 60 | 2026-12-27 | Forest Title mockup made (not approved yet). Owner's tree photo tried as Forest background: light (shady green, soft sunbeams) and dark (night) approved as a **temporary candidate**; photo, backgrounds, recipe and Home pictures in `forest/tree-photo/` | Owner to OK Title; later show all Forest pages on both backgrounds and let the owner choose (see themes.md) |
| 61 | 2026-12-28 | Forest: a deep forest built from the owner's photos (waterfall jungle + ruins canopy + golden sun) with whole clover cut-outs in card corners saved as a **temporary candidate** in `themes/forest/deep-photo/` (see themes.md). Clover source photo rights unconfirmed. Next: try the owner's new light (sunny big tree) and dark (moonlit stream) background pictures. |
| 62 | 2026-12-28 | Forest **glass style chosen** by the owner as the Forest theme for light and dark: misty fir-valley (light) and moonlit stream with fireflies (dark) backgrounds, frosted glass cards, sunlight-gold money card, fir branches with pine cones, glossy floating Add expense, floating round menu bar. Saved in `themes/forest/glass/` (see themes.md). Next: History, Compare, Me, Category in this style. |
| 63 | 2026-12-28 | Forest glass style done on History, Compare, Me and Category (light and dark), approved and saved in `themes/forest/glass/` with `page.cjs`. All Forest pages now have glass mockups. Open: background photo rights; money card colour is temporary. |
| 64 | 2026-12-28 | Forest glass popups and detail pages (Add expense, Currencies, Spending limits, Keyboard shortcuts, Add month, month picker, Income, Themes & Color), light and dark, approved and saved in `themes/forest/glass/`. No white fill inside glass; buttons glossy or frosted. Not done yet: edit expense popup, Add to home screen, Compare Filter. |
| 65 | 2026-12-28 | Wrote `design/themes/forest/IMPLEMENT.md`: a build guide for any agent (exact colours, glass, money card, buttons, menu bar, popups, fir branches, what is not designed yet). Next: build Forest in the app from that guide, plan first. Open: photo rights; money card colour temporary. |
| 66 | 2026-12-28 | Owner confirmed the Forest glass background photos (light and dark) are final and may be used in the app. Still open: money card colour is temporary. |
| 67 | 2026-12-28 | Saved the owner's original Forest background photos in `themes/forest/glass/originals/`. `make-glass-bg.py` now reads them from there. |
| 68 | 2026-12-28 | Forest: money card colour is now moss green (gold rejected), on Home, History and Login mockups. Login page glass mockup added (fog band behind the text, frosted sample cards). Guide and themes.md updated. |
| 69 | 2026-12-28 | Forest built in the app (TASK-033) on `new-ui`: CSS block in `index.css`, photos as WebP in `src/theme/forest/` (phone cut and the original wide photo for PC; dark wide has the same painted fireflies), glass cards, moss money card, glossy and frosted buttons, floating menu bar, glass popups, login fog band, fir branches (`src/components/theme/Forest.tsx`), Compare month colours, Themes page card. Typecheck, lint and build pass. Browser tests updated in `theme.cjs` but NOT run (no test browser on the build machine). | Owner checks on phone and PC; run all tests |
| 70 | 2026-12-28 | Forest dark, phones: the money card covered the moon on a Pixel 10. The photo now follows the screen width only and moves up so the moon stays between the top buttons and the money card on every phone; it stops growing above 430px wide (owner asked for that limit). CSS only, in `index.css`. Not checked in a browser. | Owner checks on phone |
| 71 | 2026-12-28 | Forest light background was blurry on phones (the 1344×756 photo was enlarged about 3×). Owner sent a 2688×1512 version, kept in `glass/originals/`; the app's light pictures are rebuilt from it at full size (phone 699×1512, PC 1920×1080, WebP). No code change. | Owner checks on phone and PC |
| 72 | 2026-12-28 | Forest light: Home's Top titles cards did not read as cards (inside glass they had only a faint line). They now get a light frosted fill, a white rim and a soft shadow (`data-inner-card`, light mode only). | Owner checks on phone |
| 73 | 2026-12-28 | Forest PC Compare: the pinned month header of the By category table showed as a pale white band (a fill inside glass can't see the photo). It is now clear until it is pinned and rows scroll under it (`data-stuck`, set by `useStuckHeader` in Compare, Forest only), then frosted. | Owner checks on PC |
| 74 | 2026-12-28 | PC Home: the Today / Safe daily pace tiles were always up to 590px wide, wider than the money card stack when it shows one or two currencies. The row now matches the stack (440px, 515px or 590px). All themes. | Owner checks on PC |
| 75 | 2026-12-28 | Forest: bar tracks (empty part of the Compare, Category and limit bars) had only a faint line inside glass, so bars were hard to read in light mode. They now have a soft fill (`data-bar-track`), light and dark. | Owner checks on phone and PC |
| 76 | 2026-12-28 | Forest: category icon tiles were hard to see on glass. Owner approved a before/after picture (`/mnt/project-files/daily-expense/previews/category-icons-before-after.png`, drawn, not a screenshot). Tiles now have a whitish base with 18% of the category colour, a white rim and a soft shadow (dark: 30% tint, faint rim); icon lines 2.2 (`data-cat-icon`). | Owner checks on phone and PC |
| 77 | 2026-12-28 | PC Compare on a narrow window: "By category" broke onto two lines, month names wrapped and the change arrow overlapped the amount. Title now stays on one line (hint goes below when there is no room), month names stay on one line, the change arrow sits above the amount when a column is narrow, and when the table would not fit the months shown the page shows the category cards instead (1, 2 or 3 per row by width; `useWidth` on the totals card). Owner approved a drawn before/after picture (`previews/compare-narrow-before-after.png`). All themes. The Forest sticky-header check now starts once the table is drawn. | Owner checks on PC by resizing the window |
| 78 | 2026-12-28 | Forest dark: glass cards were hard to see against the dark photo (only the money card stood out). Dark glass is now a lighter moss (rgba(30,52,40,.66)) with a soft white sheen at the top (`--fo-glass-sheen`), a clearer rim and top light, and a deeper shadow; sticky header tint matches. Money card and light mode unchanged. Owner approved a drawn before/after picture (`previews/dark-cards-before-after.png`). | Owner checks on phone and PC in dark mode |
| 79 | 2026-12-28 | New Year theme built (29 Dec – 4 Jan), every page, light and dark, phone and PC. Purple and gold colours from the guide; sky at the top of every page (gradient, one sun on the right, three layers of mountains, blossom branch top-left, no lanterns); light mode is daytime (clouds, balloons on Home, gold stars and confetti in place of fireworks), dark mode is the night (stars, fireworks). Home: money card with mountains art and the gift; greeting "Happy New Year <year>" (phone: inside the card, which is 54px taller in this theme; PC: right of the title), the year follows the date (Dec: next year, 1–4 Jan: this year); sparkles on Today, By category and the phone Add expense button; hills with firs on Today; soft mountains behind Daily spending (no sun). Other pages: colours, the sky, money-card art on History and Income, purple buttons. Code: `src/components/theme/NewYear.tsx`, `[data-theme="newyear"]` in `src/index.css`. Not checked in a browser (no test browser on the build machine). | Owner checks on phone and PC; run `tests/e2e/*.cjs` |
| 80 | 2026-12-28 | New Year light mode made more festive (owner: "not so attractive", approved a drawn before/after picture `previews/new-year-light-v3.png`): richer sky (lilac → pink → gold) with gold and pink light spots and a bigger sun glow, gold rim light on the mountains, fuller blossom branch, five balloons; money card purple → magenta with gold sparkles, a gold glow and bigger gold-gradient greeting; cards white → lilac with a lilac rim and a soft gold corner glow; a small gold star after Home card headings; small balloons in the daytime sparkles. Dark mode unchanged apart from the money-card sparkles and heading stars. | Owner checks on phone and PC |
| 81 | 2026-12-28 | New Year dark: no moon or sun glow at night any more (owner), and more fireworks at the top right (phone: right of the title and above the round buttons; PC: in the top padding and between the date button and the round buttons). They sit behind buttons, never over them or the title. | Owner checks on phone and PC |
| 86 | 2026-12-29 | Demo mode (owner approved the plan): "Try the demo" on Login and the `/demo` link open the whole app with sample data (95 days ending today, $ ៛ Ks, income, a limit) kept in that tab only; every built theme can be picked; Demo bar with Sign in on every page; Me shows Leave demo. Safety: the demo never calls Firebase (database and sign-in throw in the demo), never touches the signed-in person's saved choices, writes only inside its made-up account. `npm run lint` now also runs `scripts/check-demo-safety.mjs`; new test `tests/e2e/demo.cjs`. See DECISIONS, "Demo mode", and `firebase-rules.md`. | Owner checks the Firebase rules (`firebase-rules.md`) and tries the demo on staging |
| 85 | 2026-12-29 | Forest redone on every page and Login (owner approved `previews/forest-art-preview-v3.png`): no full-page photo or glass any more; the owner's painted forest is a short banner at the top that fades into the page (phone Home 290px, PC Home 320px, other pages 200 / 230px), dark green colours (pine green money card and buttons; light cream page and white cards, dark deep green), titles on the painting with a soft glow instead of a box, a few leaves falling slowly over the banner and one or two resting on card corners (never over text or buttons; still with reduced motion). Old photos and fir art removed (the large original stays in `glass/originals/`). PC art is 2172 px, a little soft on wide 2x screens. Not checked in a browser. | Owner checks on phone and PC; run `tests/e2e/theme.cjs` |
| 84 | 2026-12-29 | Blank white page after an update fixed at the root (owner saw it on staging, Android Chrome, until he cleared site data): `vercel.json` no longer answers missing script/style files with the page (real 404; only page paths go to index.html; index.html, sw.js and the manifest are never cached, `/assets` files cached for a year); `public/sw.js` never saves a page in place of a script and its cache is renamed (v3), so phones drop the old saved copy by themselves; `index.html` checks for a new `sw.js` every time; a page file that cannot load reloads the app once, then shows a "This page could not open" message with Reload instead of a white page (`src/WebRoute.tsx`). New Year Home: the fallen petals from the owner's paintings are a crisp layer of their own at the foot of the sky (cut out per painting, `src/theme/newyear/petals-*.webp`), each drifting slowly in place; still with reduced motion or Animations off; behind the page and never blocking taps. Not checked in a browser. | Owner checks staging on phone and PC |
| 83 | 2026-12-29 | New Year: the sky at the top is now the owner's own painted background in large sizes (blossom branch, dawn, mountains, fireworks, fallen petals; light morning, dark night), phone and PC, every page and Login; sharp on 2x screens (PC 2986 px on 2x, 1493 px on 1x; phone 1344 px), owner approved `previews/new-year-art-preview-v3.png`; it fades into the page before the petals reach the cards and scrolls away. Home shows the greeting as real text on it: "Happy New Year" in gold handwriting over the year in big gold italic letters with a glow; the year follows the date. The band is short (phone ~250px including the top bar) so the money card shows at once; the old drawn sky, the greeting inside the phone money card (and its extra 54px), the PC greeting beside the title and the mountains behind Daily spending are gone. Not checked in a browser. | Owner checks on phone and PC; run `tests/e2e/theme.cjs` |
| 82 | 2026-12-28 | Phone Add button (Home, History, Income) is a stack you can swipe: "Add expense" in front with "Add income" behind it, a little narrower, tilted 3° and darker, showing at the top left and bottom right, with two small dots under it for which one is in front, and no drop shadow in any theme (owner's reference picture and "no shade", 2026-12-28); a swipe shuffles the stack like a deck of cards: the front card follows the finger 1:1 (transform set straight on the element in requestAnimationFrame, no re-render), flies out to that side and tucks in behind while the back card comes forward (spring ease 360ms; a short or slow drag springs back); only the front card shakes every 30s (owner, 2026-12-28); the phone menu (Home, History, Compare, Me) is its own round-cornered bar (28px), 12px apart from the Add button, with a clear strip around them in every theme (owner, 2026-12-28); a left or right swipe swaps them, a tap opens the one in front. No "+" sign. A short shake every 30 seconds hints that it can be swiped (off with reduced motion or Animations off). Not remembered: Income starts on Add income, other pages on Add expense (History day: "Add expense to <day>"). Every theme keeps its button looks; New Year shows Add income in deep purple with gold text. Owner approved the drawn picture `previews/swipe-add-button-stack-v2.png`. PC unchanged. `SwipeAddButton` in `src/layout/AppShell.tsx`. | Owner checks on a phone |
| 79 | 2026-12-28 | Checked Duet's Forest build: type check, build and every browser test pass. Fixed: dark Forest green amounts too dark to read (`--good: #7cc59c`); duplicate React key on the money card (fir branches and snow cap both used the currency as key, which failed 53 checks in `all.cjs`); the Themes/Color tab bar is frosted instead of solid; `theme.cjs` History check marks the swipe hint as seen so the first-row peek no longer fails it. |
| 80 | 2026-12-28 | Forest merged to `main` (PR 39) and deployed. New Year: owner chose a ChatGPT design (`themes/newyear/reference/owner-chatgpt-home.webp`). Home mockup made for light and dark, phone and PC (1280, 1440, 1920), with real-looking fireworks. Owner asked Duet to draw the other pages and build it: guide `themes/newyear/IMPLEMENT.md`. Theme shows 29 Dec – 4 Jan, so ship colours + Home first. |

---

> Warning: If this file has not been updated since the last session, ask the human what happened before assuming the previous plan is still valid.




