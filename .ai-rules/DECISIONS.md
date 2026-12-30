# Decisions - `daily-expense`

This file records **why** things were built a certain way.
Before refactoring or "improving" any of the patterns below, the AI must read this file and understand the reasoning. Do not reverse a decision without explicit instruction from the user.

---

## Firebase calls live directly in components (no service layer)

**Decision:** Firebase reads and writes are made directly inside React components, not abstracted into service classes or a repository layer.

**Why:** The app is small and personal. Introducing a service layer would add complexity without meaningful benefit at this scale. The direct approach is easier to read and maintain for a solo developer.

**Do not:** Introduce a `services/`, `repositories/`, or `api/` abstraction layer as part of routine changes. Only do this if the user explicitly asks for it.

---

## Categories are predefined and fixed (not stored in Firebase)

**Decision:** Expense categories come from a local constant file `src/utils/CategoryList.ts`. They are not stored in Firebase and are not user-configurable.

**Why:** The app is for personal use by a single user. Fixed categories keep the data model simple and avoid building a full category management UI.

**Note:** A `src/pages/Category/CategoryList.tsx` screen exists but does not currently write to Firebase. Do not assume it does, and do not add Firebase persistence to it unless explicitly asked.

**Do not:** Add category CRUD, store categories in Firebase, or make them user-editable unless explicitly asked.

---

## Mixed TypeScript and JavaScript files

**Decision:** The codebase has a mix of `.tsx`/`.ts` files and older JS-style patterns. This mixed state is left as-is.

**Why:** The project was partially modernized. Full normalization would require touching many files with risk of introducing bugs for no functional gain.

**Do not:** Attempt bulk conversion of JS files to TS, or add strict TypeScript configs that would break existing files. Match the style of the file you are editing.

---

## React Bootstrap is being replaced with Tailwind CSS (gradual migration)

**Done (2026-12-25):** every page is Tailwind now; the old `src/legacy` pages (React Bootstrap, Nivo) were deleted on the owner's request. The rules below are history.

**Decision:** The project is migrating from React Bootstrap to Tailwind CSS 4. The migration is gradual - new components are written in Tailwind only, and existing Bootstrap components are converted when they are touched as part of a task.

**Why:** Tailwind gives more control over styling, reduces bundle size from Bootstrap, and aligns better with the shadcn/ui components already in use.

**Rules:**
- All new components must use Tailwind only - no new Bootstrap usage
- Only migrate an existing Bootstrap component if it is directly in scope of the current task
- Do not do speculative Bootstrap -> Tailwind rewrites as cleanup

**Do not:** Rewrite all Bootstrap components at once. Do not add new Bootstrap imports.

---

## Dev port is 43177

**Decision:** The Vite dev server runs on port `43177` instead of the default `5173`.

**Why:** Port was intentionally set to avoid conflicts with other local services. This is reflected in both `vite.config.ts` and `docker-compose.yml`.

**Do not:** Change the port without updating both files simultaneously.

---

## UI redesign decisions (TASK-023, agreed with the owner on 2026-12-22)

**Decision:** The app moves to the look in `.ai-rules/design/design-spec.md` (font Onest, grey panels, white rounded cards, blue money card, violet charts) in light, dark and auto themes.

**Decision:** One Add expense button opens one add panel (full-screen sheet on phone, right-side panel on web). The panel has a date row with ‹ › and a date picker, stays open after each save, lists what was added for that date, and on close shows the full list of that date. This replaces the older "modal popup" wording below; it is still not a separate route.

**Decision:** Totals, charts and comparisons are always grouped by currency (`$`, `៛`, `Ks`). No conversion between currencies. `$` is the front money card.

**Decision:** The name field is optional; an empty name is saved as the category name. The note field is hidden behind "+ Note"; existing notes are kept.

**Decision:** Navigation: web icon rail; phone bottom tabs Home, History, Compare, Me. The Expenses page becomes History (`/history`, with `/expenses` redirecting). Settings becomes the Me page on phone. AI tips stays in the menu as "Coming soon" until TASK-021.

**Decision:** Charts are hand-written SVG components; Nivo is removed once unused.

**Decision:** A web app manifest and a service worker let the app be installed on a phone or PC home screen. The service worker keeps a copy of the app's own files (page, scripts, styles, icons, font) so the app still opens without internet and shows a "No internet" screen. It never stores expense or income data and never touches Firebase requests. Updated 2026-12-22 on the owner's request; "no offline data" still holds.

**Why:** The owner did not like the old colors, layout or dashboard, logs most expenses later in batches for a given day, uses both PC and an Android phone, and uses three currencies.

**Do not:** Bring back the hamburger sidebar on phone, add a separate add-expense page, convert between currencies, or add offline data storage (saving or showing expenses without internet).

**Decisions made while building (2026-12-22):**
- The dashboard charts (daily line, category donut, avg per day) follow the currency on the front money card. Switching the card switches the charts.
- History keeps its period in the URL (`/history?mode=day&date=YYYY-MM-DD`, `mode=month&month=`, `mode=year&year=`, `mode=range&start=&end=`, plus `q=` for search) so Done in the add panel and links from the dashboard can open a given day. Default is the current month.
- History uses one live key-range query for every mode (day, month, year, range).
- Below 1024px (phone and tablet) History rows use tap to edit and swipe for actions; the web row buttons show from 1024px.
- Rows added in this visit are remembered in memory only (not in Firebase) to show the "New" label.
- "Hide amounts when app opens" is stored as `preferences/maskOnOpen`. When set, the eye button only changes the current visit. When never set, the old behavior stays (last state saved in `maskAmounts`).
- Edit income and delete income use the same income panel (Delete is inside the edit panel).
- Six categories were added on the owner's request (2026-12-22): Clothing, Education, Baby, Pet, Housing, My Vehicle (own car or motorbike: fuel, repair, parking). They sit before "Others". Not added: Digital (phone bills stay in Bill), Games (use Entertainment), Beauty/Cosmetics (use Personal Care).
- Hidden amounts (eye button) show four star icons in place of each number, sized to the text so they line up with `$`, `៛` and `Ks`. The number of stars never changes, so the length of a number gives nothing away. The chart tooltip hides only the amount and keeps the date. Replaces the earlier blur.
- The three money cards are one sliding stack on PC and phone. Tap a back card (or a dot on phone) or swipe on phone to bring it to the front.
- The phone top bar always has a light/dark button next to the eye button.
- App icon: the owner's plum "Daily Expense" SVG with no dark shade (`src/assets/app-icon.svg`, PNG sizes in `public/`). It replaces the old "DE" logo in the nav rail and on the login page.
- "No internet" screen (2026-12-22): covers the app while the device is offline, so nobody types an expense that cannot be saved. Closes by itself when the connection is back and shows "Back online" for a moment. Anything typed in an open panel stays.
- Unused old files were deleted on the owner's request (2026-12-22): the old sidebar and its menu parts (`components/ui/*`, `nav-*.tsx`), `theme-provider.tsx`, `hooks/use-mobile.*`, the unused `DateFilter/index.tsx`, old logo and background images in `src/assets/`, and `public/vite.svg`. `src/legacy/` is kept as reference.
- The app is split into smaller files (owner request, 2026-12-22): one file per page, loaded with `React.lazy`, and all pages preloaded in the background once the first screen shows, so tab switches stay instant. Firebase has its own file and the other libraries share one, so an app update only re-downloads the small app files. The page tells the service worker which files it loaded, so they are saved for offline use even on the first visit; files of older versions are removed.
- Compare page redesign (owner request, 2026-12-23): a $ / ៛ / Ks switch shows one currency at a time (no "in ៛ / in Ks" sub-rows). Totals are a small table (one row per month: income, spent with arrow, money left). By category: on phone one card per category with a labelled bar per month; on web a table with month names on top that stay visible while scrolling. Categories with the most spending in the latest month come first. No arrow when the month before had nothing.
- Compare allows up to 12 months (owner request, 2026-12-23; was 6). With more than 6 months the web category table would get too narrow, so web then shows the category cards (2–3 per row) like phone. Month chips use short names ("Nov 2026"); on phone they scroll sideways in one row with "Add month" first.
- Home is the overview page for any period (owner request, 2026-12-23). The month button (`src/components/PeriodButton.tsx`) opens the same One month / Range picker as Compare (`src/components/MonthRangePicker.tsx`, `pickOnly` mode; up to 12 months). Each page has one job: Home = overview of one month or a range, History = the list of expenses, Compare = months side by side. The owner found an overview inside History hard to find, so it lives on Home.
  - This month: unchanged (Today / Avg a day / Days left, daily chart with "more/less than", today's expenses).
  - Another month: nothing about today. Stats Avg a day / Spent days ("26 of 30", any currency) / Biggest day; the daily chart; "Biggest in Nov 2026" (top 5 counted expenses in the front currency, "All" opens History for that month); a "Back to this month" link. Stats also show on web for any month but this one.
  - A range: the cards show totals for all its months; stats Avg a month (finished months with spending in that currency, "of N months") / Saved (% of income) / Months; a chart with one point per month (months after this one left out); "Biggest in Jul – Dec 2026" ("All" opens History's range). No "more/less than" line.
  - Income for the period is read with one query on /income (orderByKey, from..to). The period resets to this month when the page opens; "?month=YYYY-MM" opens a month and is then removed from the URL.
- Money card and limits redesign (owner feedback, 2026-12-24): the white "Spending limits" card under the money cards felt separate from the design, and the card's Income and "left" were both white text on blue and hard to tell apart. Now the card shows "Spent" over the big amount and two boxes at the bottom: Income (see-through white) and Left (solid white, blue text), or Over (red text) when spending is above income. The monthly limit is a thin bar inside the card ("Monthly limit $900.00 · $23.00 left"; yellow from 80%, pink when over), and tapping it opens the limits window on the month shown; the stack grows only while the front card has a limit. Today's limit goes in the Today tile ("of $40.00" + bar) and the safe pace under Days left; on PC (where those tiles are hidden this month) two tiles of the same look sit under the cards. History puts its limit bars inside the blue summary card. Components: `CardLimitBar` and `TileLimit` in components/LimitBar.tsx.
- "Don't count" instead of "Leave out" (owner feedback, 2026-12-24): users did not understand "Leave out", and its ✓ icon read as "done". One wording everywhere: the action is "Don't count" / "Count" (tooltips "Don't count in totals" / "Count in totals"), a row shows "Not counted", Add expense says "not counted". Icons: circle-minus / circle-plus. The phone swipe buttons are bigger (52×76px, 12px text); "Don't count" is light blue (highlight / link colours) so it differs from the row and from the red Delete; the row opens 168px. After either action a short message shows at the bottom ("Coffee won't count in totals · Undo") for about 4 seconds, from `ToastProvider` / `useToast()` (components/Toast.tsx); on phone it sits above the bottom bar (`data-bottom-bar`).
- History row buttons on narrow PC windows (owner report, 2026-12-24): rows with Edit / Leave out / Delete buttons used to show only from 1024px wide; below that every device got the phone row (tap to edit, swipe left). A PC window 768–1023px wide has a mouse, where swiping is awkward. Now the button row shows from 768px when the device has a mouse (`md:pointer-fine:`), and always from 1024px; touch tablets and phones keep the swipe row. Below 1024px the category column is dropped and the category (and the date in Year) goes under the name, hidden when it repeats the name.
- Add expense calendar picks at once (owner request, 2026-12-24): in Add expense, one tap on a day (or Today / Yesterday) chooses it and closes the calendar; there is no "Use <date>" button. DatePicker has an `instant` prop for this; Home, History and Add income keep the "Use" button.
- Add expense: date change puts the cursor in Amount (owner request, 2026-12-24): after ‹ ›, swipe or the date picker, the cursor goes back to Amount so the next expense can be typed at once. Not when the panel first opens (it already starts in Amount). useSwipe now clears its "swallow the click after a swipe" flag on any new press, so a leftover flag can never eat the next tap.
- Add expense amount moves on to Name (owner request, 2026-12-24): typing the second digit after the decimal point moves the cursor to Name by itself. Only when that digit is typed (not on deleting back to two decimals, not for whole numbers like 5000, not when an edit opens with an amount). Enter in Name still saves.
- Spending limits per month (owner request, 2026-12-24): limits are set for a month, per currency and kind (day / month). Rules: a limit set for this month or a later one counts from that month on, until a later month sets its own; a limit set for a month that has already finished counts for that month only (saved with `once: true`, never carried); months before any limit have none; 0 = no limit (stops a carried one); clearing a box makes the month follow the month before again. Saved at `preferences/limits/months/{YYYY-MM}/{usd|khr|mmk}/{day|month}` = `{ v, once? }`. The first version's single values (`preferences/limits/{code}`) are moved into December 2026 on first read (that version only existed in December 2026). The window has a ‹ month › row (swipe on phone); empty boxes show the carried amount in grey, with one line naming the month(s) it comes from (a "$600 · from Dec 2026" placeholder did not fit on a 360px phone). Home's limits card has "Change", which opens the window on the month shown. Home, History Day and Month use the limits of the month shown.
- Swipe in Add expense too (owner request, 2026-12-24): on phone the panel's date row swipes like Home and History (left = next day, right = day before; same `useSwipe` hook). The first swipe work covered only Home and History. Date steps use a function update so two quick swipes or taps move two days.
- Add expense shows the chosen date's list (owner request, 2026-12-24): below the form the panel lists every expense already saved on the chosen date ("On 23 Dec · N items · totals", newest first, live), and it follows the date arrows and the date picker. Ones added in this panel are marked "Just added" (the latest is highlighted) and keep × to delete them at once; older ones have no × (delete them in History) and tapping them does nothing. Rows left out of totals are faded and say "left out"; the totals count only counted rows. Amounts here are not hidden by "Hide amounts" (owner decision: you are typing amounts in this panel anyway). Done says "see all of <date>" and opens that day in History whenever the date has expenses; × / Escape open History only after something was added. Edit mode shows no list.
- Spending limits (owner request, 2026-12-24): optional daily and monthly limit per currency ($, ៛, Ks), saved at `preferences/limits` as `{ show, usd: { day, month }, khr, mmk }` (Firebase keys cannot hold "$"). Kept small on purpose: it only shows progress, never blocks, sends no reminders, has no category budgets. "Show on Home" (default off) hides the limits everywhere without deleting the numbers. Home shows one small card under the money cards for the front currency (not inside the card or the stats tiles, because the stats are hidden on PC for this month): Today, This month and "Safe daily pace" = (monthly limit - spent before today) / days left including today; "Monthly limit used" when nothing is left. Another month shows only its monthly bar; a range shows nothing. History Day / Month views show each currency with a limit. Colours: blue under 80%, orange from 80%, red over. Only counted expenses count. The window saves each box when it loses focus, on Enter, or when it closes.
- Add expense currency before the amount on PC too (owner request, 2026-12-24): the $ / ៛ / Ks switch sits inside the amount box on the left, as on phone and in Add income, so Tab goes from Amount straight to Name (it used to pass the three currency buttons). The "Amount" word inside the box was dropped for room; the input keeps its "Amount" label for screen readers.
- Type check clean (owner request, 2026-12-24): `npm run typecheck` (`tsc --noEmit`) shows no errors. Fixed by adding `src/vite-env.d.ts` (Vite types for `import.meta.env` and svg imports), typing `AuthContext` (`useAuth()` returns `{ currentUser: User | null, loading }`), checking for `#root` in `main.tsx`, and leaving `src/legacy` out of `tsconfig.json`. Firebase Analytics stays (owner decision, same day).
- Tooltips (owner request, 2026-12-23): the browser's grey `title` box did not match the design, so every hover tip uses `src/components/Tip.tsx` (Radix Tooltip, re-added; it shares its base with Popover): a dark pill (white in dark mode) like the chart tooltip, 13px bold, opens after 300ms or on keyboard focus, moves to stay on screen, side menu tips open to the right. Touch does not open it, so phones show none. History "Avg per day" lists each currency on its own line and shows no tip while amounts are hidden. Do not add `title=` for tooltips; wrap the element in `<Tip label=…>`. The wrapped element must take a plain string `className`: Tip's trigger merges classNames as text, so a function className (like NavLink's `({ isActive }) => …`) is lost; use `aria-[current=page]:` classes for the open page instead.
- Hide amounts covers nested text (2026-12-23): `MaskedAmount` also masks numbers inside elements it wraps and drops their `title`, so a hover tooltip never shows an amount. Fixed History's "Avg per day" (and its tooltip) and the amount in the delete confirm box, which showed while amounts were hidden.
- Swipe to change the period on phone (owner request, 2026-12-23): on Home's month button and History's date control, swipe left = next, right = previous (like turning a page; same as Home's currency cards). Tap still opens the picker. Only the control itself takes the swipe, never the whole page, because Home's cards and History's rows already have their own swipes. Home moves one month, or a range by its own length (Jul–Dec → Jan–Jun); History moves like its arrows (a day, month, year or the range's length). Touch only (`src/hooks/useSwipe.ts`): mouse and pen do nothing, so PC is unchanged. Short vibration where the phone allows it (Android). Home's button shows faint ‹ › marks on phone instead of the calendar icon.
- Phone range labels on Home's button are shortened so the top bar fits: "Jul – Dec ’26", "Nov ’25 – Feb ’26"; below 360px "Nov–Feb". The line chart keeps its first and last x labels inside its edges, and its hover bands inside the chart (a range of months used to make the page wider than the phone).
- Compare keeps its totals (owner: "don't remove what is done in compare"). A month name in its totals table opens that month on Home.
- Compare totals (owner request, 2026-12-23): under the months, the totals table has a Total row (all chosen months; notes "Dec so far" when the running month is included), a Monthly average row and a "Saved of income" percentage (total left / total income; hidden without income). The average counts only finished months that have income or spending in the chosen currency, so empty months and the running month do not pull it down; the row says "of N months" and is hidden when no month counts. Each category shows its total over the chosen months (card header on phone, a Total column on web), and categories are sorted by that total, most first (was: by the latest month). Still one currency at a time; nothing new is stored.
- Compare "Add month" (owner request, 2026-12-23) has two tabs. One month: tap to add. Range: tap a first and a last month (across years), then "Add N months" (adds to the months shown) or "Show only these" (replaces them). Quick picks (last 3, 6 or 12 months, this year) replace the months shown. Months already shown have a check mark and are never added twice. A range is at most 12 months; "Add" is off when the total would pass 12. The button stays on at 12 months so the range tab can still replace. The picker is `src/components/MonthRangePicker.tsx`; History keeps its own month picker.
- Compare category filter (owner request, 2026-12-25): nothing above By category changes. A "Filter" button in the By category heading opens category chips ("All" + every category with spending in the chosen months and currency); closed by default. The chips wrap onto more lines on phone and PC, never a sideways scroll, so all are on one screen. Multi-select; "All" clears it. With a choice, the list shows only those categories and the bars are scaled to them; the closed button reads "Filter · N" and a "Showing N of M categories · Show all" line appears. Categories that lose their spending (months or currency changed) drop out of the choice. Page state only: not in the URL, not stored.
- Web top bar (updated 2026-12-23): every page has the eye and light/dark buttons (and Add expense where it fits) at the top right, always on the first line. They had been left out on most pages by mistake; the PRD asks for them on every page. From 1024px the title, the page controls (wrapping in their own space) and the buttons share one row; below 1024px the controls move to a row under the title.
- Their PC shortcuts are Ctrl+Y, U, A, P, R, F. Ctrl+N/T/W cannot be taken from the browser and Ctrl+C/V/X/Z are kept for editing, so Ctrl+A and Ctrl+Y were used: while the add panel is open they pick a category instead of "select all" and "redo".

---

## Add expense form opens as a popup/modal

**Decision:** The create expense form is a modal popup, not a separate page or inline form.

**Why:** Faster UX - user stays in context of their current view. Consistent with mobile-friendly interaction patterns.

**Do not:** Create a separate `/add-expense` route or render the form inline in the expense list.

---

## Active/Inactive toggle is stored per expense record

**Decision:** Each expense record in Firebase has an `active` boolean field. Inactive expenses are excluded from all total calculations but remain in the database.

**Why:** User may want to temporarily exclude an expense (e.g. a reimbursable cost) without deleting it permanently.

**Firebase impact:** All total calculation logic must filter by `active: true`. Do not assume all records in Firebase should be summed.

---

## Monthly income is stored separately from expenses

**Decision:** Monthly income is stored as a separate Firebase node, not mixed with expense records.

**Suggested path:** `/expenses/users/{uid}/income/{YYYY-MM}` with a `amount` and `currency` field.

**Why:** Income and expenses are conceptually different and queried independently. Mixing them would complicate filtering logic.

**Do not:** Store income as a special expense record with a negative amount or a special category.

---

## AI analytics page uses Anthropic API

**Decision:** The AI analytics suggestion page calls the Anthropic API to analyze the user's spending data and return saving suggestions per category.

**Why:** On-device analysis would be too limited. A real LLM can give meaningful, contextual suggestions.

**Rules:**
- Only call the API when the user explicitly opens or refreshes the analytics page - do not call on every render
- Never send personally identifiable information to the API - only send aggregated category totals
- Handle API errors gracefully with a user-facing message

---

**Decision:** There are no unit tests, integration tests, or test configuration files in this project.

**Why:** Personal project, solo developer, moving fast. The cost of maintaining tests outweighs the benefit at this stage.

**Do not:** Generate test files, install testing libraries, or scaffold test configs unless explicitly asked.

## Choose currencies (owner decision, 2026-12-25, TASK-026)

**Decision:** The user picks their currencies on Me → Currencies from every currency the browser knows (about 160, searchable, popular ones first), **up to 3 at a time**, in order (the first is shown first on Home and is the default in Add expense). A new user is asked once ("Which currencies do you use?") with the device region's currency already picked. Someone who already had expenses keeps $, ៛, Ks without being asked.

**Why:** Most people use one currency, travellers two, and three covers cases like the owner's ($, ៛, Ks). More than three makes the card stack, the Add expense switch and the totals hard to read.

**How:**
- Records store an ISO code (`USD`, `THB` …). Old records with `$`, `៛`, `Ks` are read as `USD`, `KHR`, `MMK` by `currencyCode()`; nothing is rewritten.
- Signs and decimals come from the browser (`Intl`), except `$`, `៛`, `Ks`, which stay as the app always showed them (៛ and Ks show decimals only when the amount has them). A sign several currencies share (`$`, `¥`, `£`) stays bare for the best-known one; others get their longer sign (`A$`) or code (`SGD`).
- Removing a currency deletes nothing. Wherever a period has money in a removed currency, it still shows (its own card on Home, a tile in History, an option in Compare, the switch when editing such an expense).
- With one currency: one full-width card, no dots, no swipe hint, and Add expense shows the sign only (no switch).
- No exchange rates: currencies are never added together.

---

## Phone hints for hidden actions (owner request, 2026-12-25, TASK-028)

**Decision:** On phone, History shows a line above the list ("Swipe a row left to delete it or not count it.") and the first row slides open for a moment on each visit, until the user has swiped a row once (remembered on the device, `localStorage.swipeHintSeen`). A touch during the slide stops it and works as a normal tap. Add expense shows "Category · 19" above the chips, and the category strip has an edge fade with a round › (and ‹ once scrolled) button that scrolls most of a screen; each disappears at its end. The buttons add no Tab stop. PC is unchanged (its buttons are always visible).

**Why:** Users could not tell that rows swipe, or that more categories were off screen (6 of 19 show on a phone).

**Not done (on purpose):** putting the most used categories first. It would move the chips under the Ctrl+letter shortcuts; a separate task if wanted.

**Swiped row tint (TASK-029):** while a row is moved (dragged, peeking or left open) its whole strip gets a light-blue tint (`bg-highlight`), rounded corners and a faint ring, and it fades back to the card colour once closed, so it is clear which row is sliding.

---

## Browser tests in the repo (owner decision, 2026-12-25, TASK-031)

**Decision:** Browser tests live in `tests/e2e/`: plain Node scripts that drive the real app in headless Chromium with Playwright, against a test server (`npm run test:server`, port 5199) that swaps Firebase for fakes in `tests/e2e/mocks/` (sample data, date fixed to 22 Dec 2026). Each script prints `N passed, M failed`. Screenshot-only helper scripts are not kept. Playwright is not an app dependency.

**Why:** The owner wants to see which checks were made for each change. Before this, the scripts lived only in a private scratch folder.

**How to apply:** Each new feature or fix adds or updates a script and its README row. Small changes run only the scripts for that area; changes across the whole app run all of them. This replaces the old "no test files" rule.

---

## Home: limit ring, Top titles, spending pages (owner decision, 2026-12-25, TASK-032)

**Decision:** The money card shows the monthly limit as a ring beside Spent (white under 85%, amber to 100%, pink over), with "Monthly limit" and a left/over pill; no ring without a limit or for a range. Under By category, a sideways "Top titles" row shows each category's top title. Tapping a tile, or a By category row (not the grouped "Others"), opens `/spending/:category` (By title / All); a title opens `/spending/:category/title` (expenses by date, tap to edit). Titles group by trimmed, space-collapsed, lower-case name within a category; the most used spelling is shown.

**Why:** The owner wanted to see repeated expenses per category without mixing it into History, and a clearer limit view (from a sample design). The app saves no time of day, so the title page shows notes instead of times.

**How to apply:** Keep these pages out of the bottom nav (Home stays active there) and without the Add expense button. Delete and "don't count" stay in History.

---

## Themes & Color (owner decision, 2026-12-25, TASK-033, planned)

**Decision:** 6 themes. The Color theme keeps today's look and lets the user pick Blue, Violet or Plum; Forest, Christmas, New Year, Valentine and Thingyan each use only their own colors. Festival themes switch on by themselves from 10 days before to 3 days after (a setting turns this off). The layout does not change.

**Why / How to apply:** See `.ai-rules/design/themes.md` for every detail, colors, dates, design rules and status. Read it before theme work; do not rely on memory.

---

## Themes & Color: how it is built (TASK-034, 2026-12-25)

**Decision:**
- Themes are CSS variables on `<html>`: `data-theme` (`color`, `christmas`) and `data-color` (`blue`), next to the `.dark` class. Color · Blue uses the old values, so it looks exactly as before. New tokens (`selected`, `title`, `subtitle`, `bar`, `money-left`, `over-pill`, `donut-1..4`, `month-newest`, `income-card`, `toast-action`, …) default to today's colors.
- The look is saved in Firebase `preferences/appearance` = `{ theme, color, seasonal, animations }` and in the browser. A small script in `index.html` sets the theme before the app loads, so there is no flash of blue. It uses the shown theme's dates saved by the app (`appearance-active`); after a festival starts or ends while the app was closed, or on a new device, the first open can show the user's own theme for a moment before the app corrects it.
- New users: Color · Blue with Seasonal themes **on** and Animations on, so in 15–28 Dec Christmas shows by itself.
- Seasonal rule, one tested function (`festivalOn` in `src/theme/appearance.ts`): a festival shows from 10 days before its first main day to 3 days after its last; when windows overlap the closer main day wins, on a tie the upcoming one. A festival not built yet (New Year, Valentine, Thingyan) still wins its days, so the user's own theme shows then (for example Color on 29 Dec), not Christmas. Thingyan days per year are a table (13–17 Apr for now; check each year).
- Picking a theme by hand while a festival is on by the seasonal rule turns Seasonal themes off (with an Undo message); otherwise the festival would keep replacing the choice.
- Decoration is drawn by components in `src/components/theme/` that render nothing outside Christmas. They measure text and buttons and keep out of them, and never take clicks. Elements that hold decoration use the `xm-host` class, which is `position: relative` only in Christmas.
- Falling snow runs only with Animations on and no "reduce motion" in the system (`data-motion` on `<html>`); the still decoration stays.
- The test fake data saves Color · Blue with Seasonal off, so the other test scripts keep testing the normal look on 22 Dec; `theme.cjs` tests the themes.

**Why:** The owner asked for themes that change colors and add decoration only, with Color · Blue exactly as today, no flash at start, and the seasonal switch in one pure function.


---

## Forest theme: redone with a painted banner (2026-12-29)

**Decision:** (replaces the glass style below; the owner did not like it)
- No full-page photo and no glass. The owner's own painted forest (morning sun for light, moonlit night for dark; phone 1672 px and PC 2172 px wide, never upscaled, webp with a jpg fallback in `src/theme/forest/`) is a band at the top of every page and the login card that fades into the page, like New Year: `ForestScene` in `src/components/theme/Forest.tsx` (PC: about half the screen high on every page, owner 2026-12-29; phone Home 290px, other phone pages 200px; login 300px).
- Dark green colours: pine green money card and big buttons, cream page with white cards (light), deep green page and cards (dark). Cards are solid with a thin rim and a soft shadow.
- Titles and notes on the painting have no box: a soft glow in the page colour behind the letters (`text-shadow` on `<main>`, taken off inside cards, buttons, fields and popups).
- Leaves: a few fall slowly over the banner (`ForestFall`), and one or two rest on card corners (`FirSprays`, the old name kept; art in `src/theme/forest/leaf.ts`). Card leaves measure the card and never cover text, numbers, icons, buttons or fields. Never in the way of a tap; still with Animations off or reduced motion.
- Animals (owner's paintings, 2026-12-29, cut out without their grass, webp at 2x in `src/theme/forest/animals/`): `ForestAnimal` puts one in a free card corner (measured, like the leaves; left out when no corner is free) or in the flow (`inline`); `ForestChartPals` puts a bird (an owl at night) on the highest point of the right half of the daily line and a small butterfly above its lowest stretch. Vine (owner's painting, `ForestVine`): hanging from the By category top-right corner, the largest size that clears everything; other cards (via `FirSprays`) get the green or the purple vine, mixed per card, sized to fit, only where the top-right corner is free and no corner animal or vine is there; frog: empty lists; rabbit: end of the History list; fawn: Income card; fox: end of Compare; hedgehog and raccoon: Me. A little dimmer in dark mode, soft shadow under each, never in the way of a tap; the butterfly is still with reduced motion. The daily line is forest green in Forest. At night (dark mode only): the owl, a luna moth in place of the butterfly, half the falling leaves, a few softly glowing fireflies drifting over the banner and three or four bats of different sizes crossing the sky each way at their own times.
- The old glass hooks (`data-frost`, `data-photo-chip`, `data-dim`, `data-fade`, `data-tall`, …) stay in the markup but do nothing now; `data-glossy` still marks the big filled buttons.

**Why:** The owner asked for Forest in the New Year way (short banner, data visible at once), sent the paintings and approved `previews/forest-art-preview-v3.png`.

---

## Forest theme: how it is built (TASK-033, 2026-12-28) (replaced 2026-12-29)

**Decision:**
- Forest is one CSS block in `src/index.css` (`[data-theme="forest"]` and `.dark[data-theme="forest"]`): theme tokens plus rules on existing classes (`.bg-card` becomes glass; `.bg-card`, `.bg-panel` and `.bg-soft` inside glass lose their fill and keep a thin line; `.bg-selected` gets a small gloss; `.bg-money` and `.bg-income-card` get a rim and shine). Rims and lines are inset shadows, never real borders, so nothing moves by a pixel.
- A few data hooks mark what classes cannot tell: `data-glossy` (big filled buttons), `data-frost` (outline buttons, round icon buttons, Delete; `"month"` on month buttons, which keep their today border), `data-photo-chip` (titles and notes on the photo; `"center"` for the History hint), `data-dim` (the dark layer behind popups), `data-fade` (scroll fades), `data-swipe-cover` / `data-swipe-actions` (History rows), `data-tall` (History's list card), `data-rail` (PC menu rail), `data-fo-login` / `data-fo-login-text` (login). They do nothing in other themes.
- The photo is `body::before` (fixed, behind everything), so it only downloads while Forest is shown. Phones use the tall cut from the mockups; screens 768px and wider use the owner's original wide photo (dark: with the same painted fireflies, made by the same recipe as `make-glass-bg.py`).
- Fir branches: `FirSprays` in `src/components/theme/Forest.tsx` (art in `src/theme/forest/fir.ts`), placed by hand per card. Each spray measures the card (like the Christmas decoration) and shrinks until it clears every word, number, icon and control, or is left out. Home uses the mockup's sizes; other cards pick sizes from their own size, as the mockup script did. History has none.
- `ConfirmDialog` and `DatePicker` now render into `document.body`, because a blurred (glass) panel around them would trap their full-screen layer. They look the same in every theme.

**Why:** The owner approved the glass mockups and asked for no layout changes; the mockups were made with a script that found elements by their look, so the app uses real tokens, classes and hooks instead (see the guide).

---

---

> Warning: If you think a decision here should be changed, say so and explain why - do not silently reverse it.


## New Year theme: how it is built (TASK-033, 2026-12-28)

- Owner choices on the drawn Home (2026-12-28): purple and gold; light mode is daytime, so no fireworks there (balloons on Home, gold stars and confetti, clouds and the sun); dark mode is the night with stars and fireworks; one sun only, in the sky at the top (none on the money card or the chart); no lanterns at all ("remove chinese lamp"); the year in the greeting follows the date.
- The owner then said to build every page without more drawings and check it later.
- Decorations are in `src/components/theme/NewYear.tsx` (each part renders nothing in other themes): `NewYearScene` (the sky, first in `<main>` and on Login), `NySpark` (firework at night, confetti in the day), `NyGreeting`, `NyGift`, `NyHills`, `NyChartArt`. Hosts get `data-ny-host`; their content paints above the decoration.
- Colours are CSS variables in `[data-theme="newyear"]` / `.dark[data-theme="newyear"]` in `src/index.css`; money cards (Home, History summary, Income, Login sample) get the mountains art through CSS on `.bg-money` / `.bg-income-card`.
- The only layout change: on phone the money card is 54px taller in this theme, for the greeting.
- Update 2026-12-29 (owner): the drawn sky (gradient, sun, clouds, mountains, balloons, fireworks) is replaced by the owner's own painted backgrounds, which he gave for this app (blossom branch, dawn sky, mountains, fireworks; light = morning, dark = night). The owner then sent large versions (PC 2986 x 1280, phone 2688 x 1512; smaller branch, fallen petals at the bottom) and approved the composite preview `previews/new-year-art-preview-v3.png`. Files: `src/theme/newyear/art-pc-{light,dark}-{1x,2x}.webp` (1493 / 2986 px, picked by screen density) + `.jpg` (1493 px), `art-phone-{light,dark}.{webp,jpg}` (1344 px); never upscaled. `NewYearScene` shows them pinned left (the branch always shows), covering the width and fading into the page before the fallen petals reach the cards: phone Home the whole painting (16:9), PC Home 340px (light keeps the part from the branch to the mountains, dark from the branch to the horizon), other pages 170 / 230px, Login 300px; it scrolls with the page. The greeting is real text over it (`NyHero`, between the top bar and the Home content): "Happy New Year" in Great Vibes and the year in Playfair Display ExtraBold Italic (OFL, self-hosted), gold gradient with a glow. The year is `greetingYear()` (December: next year; from 1 January: this year), so it changes by itself every year. The fallen petals at the bottom of the paintings are cut out into their own transparent strips (`petals-{pc,phone}-{light,dark}.webp`, boxes in `PETALS`) and shown by `NyPetals` on Home as a crisp layer where the painting fades out (phone: where they are painted; PC: along the bottom of the 340px band), each petal drifting slowly in place (owner chose this over a taller band, 2026-12-29). The owner asked to keep this band short so the spending card shows at once, so `NyGreeting` (inside the phone money card and beside the PC title), the 54px taller phone money card and `NyChartArt` are gone.

## Demo mode: try the app without signing in (owner decision, 2026-12-29)

**Decision:** Visitors can try the whole app without signing in. "Try the demo" on the login page and the `/demo` link start it. The owner chose: the demo's changes stay until the tab closes (reset on Leave demo and Sign in); both ways in; the demo opens with today's festival theme when there is one (New Year now), otherwise Color. Every built theme can be picked on any day in the demo (as in the app); themes not built yet stay "Coming soon".

**Safety first (owner: the demo must never be a way into his data):**
- The demo never uses Firebase. `src/data/db.ts` gives the demo its own small database (`src/demo/store.ts`); every real database function there also throws while the demo switch is on. `getAppAuth()` in `src/firebaseConfig.ts` throws in the demo, so Firebase sign-in is never started and a saved sign-in on the browser is never read. Analytics is not started in the demo.
- The demo account is made up (`uid` "demo", name "Demo", no email). The demo store only reads and writes inside `expenses/users/demo`; any other path reads as empty and writing there fails.
- Sample data (`src/demo/seed.ts`, about 95 days ending today, $ ៛ Ks, income, a limit) and every demo choice live in this tab's sessionStorage: the switch `demo-mode` and keys starting `demo:`. The signed-in person's localStorage keys (theme, appearance, last currency, hints) are never read or written in the demo (`appStorage` in `src/demo/mode.ts`; the start-up script in index.html does the same).
- A signed-in browser cannot start the demo: `/demo` and `/login` send a signed-in person to their own Home. Starting and leaving the demo reload the page, so nothing in memory carries across.
- `scripts/check-demo-safety.mjs` (part of `npm run lint`) fails if a file goes around these doors. `tests/e2e/demo.cjs` fails if the demo makes any Firebase call.

**What the demo changes on screen:** a Demo bar at the top of every page ("Sample data. Nothing you do here is saved." and Sign in); Me shows "Demo · Sample data · nothing is saved", no Add to home screen, and "Sign in with Google" and "Leave demo" in place of Sign out.

**Outside the code (owner checks in the Firebase console):** see `.ai-rules/firebase-rules.md`. The database rules are not in this repo, so they cannot be checked here.

## Auto light / dark by the clock (owner decision, 2026-12-30)

**Decision:** The Me page keeps three choices, Light / Dark / Auto. Auto now goes by the clock, not the phone's setting: light from 6 AM to 6 PM on the phone's own time, dark from 6 PM to 6 AM. The owner chose fixed hours over real sunrise and sunset (no location permission needed; in Phnom Penh sunrise and sunset stay within about half an hour of 6 all year) and did not want a separate "follow the phone" choice.

- `clockTheme` and the hours (`DAY_START_HOUR`, `DAY_END_HOUR`) are in `src/context/ThemeContext.tsx`; the start-up script in `index.html` uses the same hours so the first screen is right.
- While the app is open it switches at 6 AM / 6 PM, and checks again when the app comes back to the front.
- The top bar sun/moon button still picks a fixed Light or Dark; tapping Auto on the Me page goes back to the clock.
- The choice stays in this browser only (not Firebase), as before; the demo keeps its own copy in the tab.
- Status bar fix: both `theme-color` tags now get the color of the app's own light / dark look, so the phone's top bar matches the app even when the phone's setting differs.
