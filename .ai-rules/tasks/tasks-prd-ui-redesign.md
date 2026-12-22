# Tasks — UI Redesign (from `prd-ui-redesign.md`)

Work through this list with `/process-task-list .ai-rules/tasks/tasks-prd-ui-redesign.md`:
one subtask at a time, show the change first, wait for "yes", then mark `[x]`.
Read `.ai-rules/design/design-spec.md` before any UI subtask, and the matching file in `.ai-rules/design/screens/`.

## Relevant Files

- `src/index.css` - Theme tokens (light and dark), font.
- `index.html` - Onest font link, theme-color meta, manifest link, app title.
- `src/context/ThemeContext.tsx` - Add the Auto (follow device) option.
- `src/context/MaskContext.tsx` - Unchanged logic; used by the new components.
- `src/components/MaskedAmount.tsx` - Unchanged; wrap new amounts with it.
- `src/layout/AppShell.tsx` - Replace sidebar with web icon rail + phone bottom tabs.
- `src/components/ui/sidebar.tsx` - Stops being used by AppShell (do not delete without asking).
- `src/WebRoute.tsx` - Add `/history`, redirect `/expenses` to `/history`.
- `src/components/AddExpenseModal.tsx` - Becomes the new add/edit expense panel (or is replaced by `src/components/AddExpensePanel.tsx`).
- `src/components/AddIncomeModal.tsx` - Same pattern as the expense panel.
- `src/components/DateFilter/*` - Reused for the date picker; add "has expenses" dots and missing-day outline.
- `src/components/charts/LineChart.tsx` - New hand-written SVG line chart.
- `src/components/charts/Donut.tsx` - New hand-written SVG donut.
- `src/components/CurrencyCards.tsx` - New card stack ($ front, ៛ and Ks behind).
- `src/utils/money.ts` - New helper: totals grouped by currency, skipping `active === false`.
- `src/utils/CategoryConfig.tsx` - Category colors and icons (reuse).
- `src/pages/Dashboard/*` - Rebuilt Home/Dashboard.
- `src/pages/Expenses/index.tsx` - Becomes `src/pages/History/index.tsx`.
- `src/pages/Compare/index.tsx` - Restyle.
- `src/pages/Income/index.tsx` - Restyle + add button on page.
- `src/pages/Settings.tsx` - Becomes the Me / Settings page.
- `src/pages/Analytics.tsx` - "AI tips — Coming soon" placeholder, restyled.
- `src/pages/Login.tsx` - Restyle.
- `public/manifest.webmanifest`, `public/sw.js`, `public/icons/*` - New, for Add to home screen.
- `src/main.tsx` - Register the service worker.
- `package.json` - Remove `@nivo/core` and `@nivo/line` at the end (ask first).
- `.ai-rules/TASKS.md`, `.ai-rules/HANDOFF.md` - Keep status up to date.

## Tasks

- [x] 1.0 Fix the current bugs (PRD section 9) before the redesign
  - [x] 1.1 Add `src/utils/money.ts` with a helper that sums active expenses per currency (`$`, `៛`, `Ks`) and per category per currency.
  - [x] 1.2 Expenses page: use the helper so `៛` and `Ks` totals show next to `$` (temporary display is fine; the redesign replaces it).
  - [x] 1.3 Dashboard and Compare: use the helper so no currency is dropped. (The old Nivo daily chart still draws `$` only; the new chart in 5.3 follows the front card's currency.)
  - [x] 1.4 `AddExpenseModal.tsx`: on edit, keep the record's existing `active` value instead of writing `true`.
  - [x] 1.5 Fix average per day: past month = days in that month; current month = days so far; past year = days in that year; Range = days in the range; Day = no average.
  - [x] 1.6 Dashboard "vs last month": compare with the same days of the previous month (day 1 to today's day number).
  - [x] 1.7 Remember the last currency in both add modals (`localStorage`), instead of resetting to `$`.
  - [x] 1.8 Income modal: show the saved entry so the user knows it worked (a short "Saved" line is enough until task 8.0).
  - [x] 1.9 Recent expenses: within the same day, newest first.
  - [x] 1.10 Toggle: treat a missing `active` as `true` and write `active: false` on the first tap.

- [x] 2.0 Theme, font and tokens
  - [x] 2.1 Load Onest in `index.html` and set it as the body font.
  - [x] 2.2 Replace light tokens in `src/index.css` with the design-spec light values.
  - [x] 2.3 Replace dark tokens with the design-spec dark values.
  - [x] 2.4 Add extra tokens the spec needs (panel, blue gradient, chart violet, soft row, highlight row).
  - [x] 2.5 `ThemeContext`: add Auto (follow `prefers-color-scheme`), keep `localStorage` key `theme`.

- [x] 3.0 App shell and navigation
  - [x] 3.1 Web icon rail (Dashboard, History, Income, Compare, AI tips with "Coming soon", Settings, avatar).
  - [x] 3.2 Phone bottom tab bar (Home, History, Compare, Me) shown below 768px; remove the hamburger trigger.
  - [x] 3.3 Top bar per page on web: title/search, date control slot, Hide amounts, Theme, Add expense button.
  - [x] 3.4 Remove the sidebar Quick Actions block.
  - [x] 3.5 Routes: add `/history`, redirect `/expenses` to `/history`; keep auth guards.

- [x] 4.0 Add expense panel
  - [x] 4.1 Panel container: full-screen sheet on phone, right-side panel on web, close (×) button.
  - [x] 4.2 Date row: ‹ button, date button, › button; ‹ › move one day.
  - [x] 4.3 Date picker: month grid, month ‹ ›, Today / Yesterday, "Use <date>" button.
  - [x] 4.4 Date picker: blue dot on days with expenses, dashed outline on past days with none (one month query, keys only).
  - [x] 4.5 Amount field + `$ / ៛ / Ks` switch, remembering the last currency.
  - [x] 4.6 Optional name (empty → category name); "+ Note" link that reveals the note field.
  - [x] 4.7 Category chips (13), Ctrl+letter shortcuts kept, letter shown on chips (web).
  - [x] 4.8 "Add to <date>" button and Enter to save; form clears but keeps date, currency, category; focus back to amount.
  - [x] 4.9 "Added to <date>" list inside the panel, newest first, "Just added" label, × removes the record from Firebase.
  - [x] 4.10 "Done" and × close the panel and open History Day view for that date, marking rows added in this session "New".
  - [x] 4.11 Edit mode: same panel, filled in, keeps `active`; date change moves the record (existing logic).
  - [x] 4.12 Open the panel from every Add expense button (top bar on web, bottom button on phone).

- [x] 5.0 Dashboard (Home)
  - [x] 5.1 `CurrencyCards` stack ($ front; ៛, Ks behind; swipe on phone, click on web).
  - [x] 5.2 Small stats: Today, Avg per day, Days left.
  - [x] 5.3 `LineChart` SVG component (violet line, soft fill, tooltip, masked axis).
  - [x] 5.4 Daily spending card with "x% more/less than <prev month> 1–<day>".
  - [x] 5.5 `Donut` SVG component and "By category" card (top 3 + Others).
  - [x] 5.6 Today list card with "All" link.
  - [x] 5.7 Round icon buttons under the card stack (web).
  - [x] 5.8 Phone order: cards → stats → Today → donut. Remove Savings rate, Largest expense, Income sources.

- [x] 6.0 History page (replaces Expenses)
  - [x] 6.1 Move `src/pages/Expenses/index.tsx` to `src/pages/History/index.tsx` (ask before moving).
  - [x] 6.2 Day / Month / Year / Range tabs + ‹ › date control + picker.
  - [x] 6.3 Summary row ($ card, ៛, Ks, top category, avg per day).
  - [x] 6.4 Category chips with amounts and "All".
  - [x] 6.5 Day groups with per-currency totals; web row buttons Edit / Count in totals / Delete.
  - [x] 6.6 Phone rows: tap to edit, swipe left for Delete and Count in totals.
  - [x] 6.7 "Not counted" faded rows; "New" label for rows just added (from 4.10).

- [x] 7.0 Compare page restyle
  - [x] 7.1 Month chips + "Add month" (max 6).
  - [x] 7.2 Month cards (income, spent, bar, money left; latest month blue).
  - [x] 7.3 Category rows with one bar per month and change arrows; per-currency totals.

- [ ] 8.0 Income page and add income panel
  - [ ] 8.1 Month total card and list by month, restyled.
  - [ ] 8.2 "Add income" button on the page.
  - [ ] 8.3 Add income panel in the same pattern as 4.0 (stays open, shows what was added).

- [ ] 9.0 Me / Settings and AI tips placeholder
  - [ ] 9.1 Me page: profile, Income, Compare months, Theme (Light/Dark/Auto), Hide amounts when app opens, Add to home screen, Keyboard shortcuts, Sign out.
  - [ ] 9.2 AI tips page: "Coming soon" placeholder in the new style.

- [ ] 10.0 Login page restyle
  - [ ] 10.1 Card-stack visual, headline, "Continue with Google" button.

- [ ] 11.0 Add to home screen
  - [ ] 11.1 `public/manifest.webmanifest` with name, short name, colors, icons (192, 512).
  - [ ] 11.2 Minimal `public/sw.js` (install + fetch pass-through, no offline data) and register it in `src/main.tsx`.
  - [ ] 11.3 "Add to home screen" row in Me triggers the browser install prompt when available.

- [ ] 12.0 Finish
  - [ ] 12.1 Loading skeletons and empty states on every page (absorbs TASK-018).
  - [ ] 12.2 Remove Nivo from `package.json` once unused (ask first).
  - [ ] 12.3 Check every screen at 360px, 390px and 1440px, light and dark.
  - [ ] 12.4 Owner checks on his Android phone and PC.
  - [ ] 12.5 Update `TASKS.md`, `HANDOFF.md`, `DECISIONS.md` with what was done.
