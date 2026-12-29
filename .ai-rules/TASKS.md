# Tasks - `daily-expense`

This file tracks the **current active work**. It is updated by the human at the start and end of every session.

The AI must read this file before doing anything. If a task is listed here, work on it step by step and wait for approval at each step. Do not jump ahead.

---

## How to Use This File

**At the start of a session:**
- Human tells the AI which task to work on
- AI reads this file and `HANDOFF.md` to understand context
- AI proposes a step-by-step plan
- Human approves or adjusts the plan
- AI executes one step at a time, showing diff before each change

**At the end of a session:**
- Human updates `HANDOFF.md` with what was done and what is next
- Human updates task status in this file

---

## Status Legend

| Label | Meaning |
|-------|---------|
| `NOT_STARTED` | Not started |
| `IN_PROGRESS` | In progress |
| `DONE` | Done |
| `PAUSED` | Paused / blocked |

---

## Full Rewrite Notice

This is a **full rewrite**. The existing code is treated as reference only - not as a base to build on. Tasks must be completed in order. Do not skip ahead. Each phase is a foundation for the next.

The AI must not reuse old code unless the human explicitly says so.

---

## Phase 1 - Foundation

### TASK-001 - Project Cleanup & Setup Verification
**Status:** `DONE`
**Description:** Clean the existing codebase down to a known good starting point. Verify all tooling works before writing any new code.
**Steps:**
- [x] Review existing folder structure with human - agree what to keep vs remove
- [x] Remove old page components, old routes, and unused files - show list and get approval before deleting anything
- [x] Verify Tailwind CSS 4 is correctly configured and working
- [x] Verify Firebase config is working (`src/firebaseConfig.ts`)
- [x] Verify Vite dev server runs correctly on port `43177`
- [x] Verify Docker setup still works
- [x] Review `package.json` - show list of potentially unused dependencies and ask before removing any
- [x] Confirm folder structure matches what is documented in `AI.md`

---

### TASK-002 - App Shell & Layout
**Status:** `DONE`
**Description:** Build the main layout wrapper that every page will live inside. This includes the outer shell, sidebar or top navigation skeleton, and the content area. No real pages yet - just the frame.
**Steps:**
- [x] Agree on navigation style with human (sidebar vs top nav vs bottom nav for mobile)
- [x] Build layout component in `src/layout/` using Tailwind only
- [x] Set up responsive behavior - must work on mobile browser and desktop
- [x] Add placeholder content area where pages will render
- [x] Wire layout into `src/App.tsx`
- [x] Verify layout renders correctly at mobile and desktop sizes
---

### TASK-003 - Routing Structure
**Status:** `DONE`
**Description:** Define all app routes in one place. No page content yet - just route definitions with placeholder pages so navigation works end to end.
**Steps:**
- [x] List all planned pages with human and agree on route paths
- [x] Set up routes in `src/WebRoute.tsx` using React Router 7
- [x] Create empty placeholder page components for each route in `src/pages/`
- [x] Apply auth guard to all protected routes using existing pattern in `src/WebRoute.tsx`
- [x] Verify navigating between routes works without errors

**Planned routes (confirm with human before implementing):**
- `/login` - Login page (public)
- `/` - Dashboard (protected)
- `/expenses` - Expense log (protected)
- `/income` - Monthly income (protected)
- `/analytics` - AI analytics (protected)
- `/settings` - Settings / dark mode toggle (protected)

---

## Phase 2 - Authentication

### TASK-004 - Login Page
**Status:** `DONE`
**Description:** Build the login page UI with Google sign-in button. Clean Tailwind design, mobile-friendly.
**Steps:**
- [x] Build login page in `src/pages/Login.tsx`
- [x] Add Google sign-in button using existing Firebase auth popup flow
- [x] Handle loading state while auth is in progress
- [x] Handle error state if sign-in fails
- [x] Redirect to `/` (dashboard) after successful login
- [x] If user is already logged in, redirect away from `/login` automatically
- [x] Verify on mobile browser

---

### TASK-005 - Auth State & Route Protection
**Status:** `DONE`
**Description:** Ensure auth state is properly managed across the app. Protected routes redirect to login if not authenticated. Auth context provides user data to all pages.
**Steps:**
- [x] Review existing `src/context/AuthContext.tsx` - no changes needed, already correct
- [x] Ensure auth state persists correctly across page refresh
- [x] Verify all protected routes redirect to `/login` when not authenticated
- [x] Verify `/login` redirects to `/` when already authenticated
- [x] Add sign-out functionality to navigation

---

## Phase 3 - Core Expense Features

### TASK-006 - Add Expense Modal
**Status:** `DONE`
**Description:** Build the add expense form as a modal popup. This is the primary way users enter data - get this right before building any list views.
**Steps:**
- [x] Build modal wrapper using shadcn/ui Dialog or Radix UI Dialog - Tailwind only
- [x] Build expense form inside modal with fields: name, amount, currency, category, date, note (optional)
- [x] Populate category dropdown from `src/utils/CategoryList.ts`
- [x] Default date to today
- [x] Wire up Firebase write to `/expenses/users/{uid}/daily-expenses/{YYYY-MM-DD}/{expenseId}`
- [x] Add `active: true` field to every new expense record
- [x] Handle form validation, loading state, and error state
- [x] Close modal and refresh list on success
- [x] Trigger modal from a clearly visible add button in the app shell
- [x] Verify modal works on mobile browser

---

### TASK-007 - Expense List Page
**Status:** `DONE`
**Description:** Build the main expense log page showing a list of expenses. Basic list first - filters and views come later.
**Steps:**
- [x] Build expense list page in `src/pages/Expenses/`
- [x] Read expenses from Firebase for the current user
- [x] Display each expense: name, amount, currency, category, date
- [x] Show loading state while data is fetching
- [x] Show empty state when no expenses exist
- [x] Show error state if Firebase read fails
- [x] Verify list renders correctly on mobile and desktop

---

### TASK-008 - Edit Expense
**Status:** `DONE`
**Description:** Allow user to edit an existing expense. Reuses the add expense modal with pre-filled values.
**Steps:**
- [x] Add edit button to each expense list item
- [x] Open add expense modal pre-filled with existing expense data
- [x] Wire up Firebase update call on submit
- [x] Handle loading and error states
- [x] Verify edit works and updates the list correctly

---

### TASK-009 - Delete Expense
**Status:** `DONE`
**Description:** Allow user to delete an expense with a confirmation step.
**Steps:**
- [x] Add delete button to each expense list item
- [x] Show confirmation dialog before deleting (reuse shadcn/ui Dialog or Alert)
- [x] Wire up Firebase delete call
- [x] Handle loading and error states
- [x] Remove expense from list on success

---

### TASK-010 - Active/Inactive Toggle per Expense
**Status:** `DONE`
**Description:** Add a toggle to each expense to include or exclude it from total calculations. Inactive expenses stay in the database but are excluded from all totals.
**Steps:**
- [x] Add toggle button to each expense list item
- [x] Wire up Firebase update to set `active: true/false`
- [x] Show inactive expenses visually distinct (greyed out)
- [x] Ensure all total calculation logic filters by `active: true`
- [x] Handle toggle loading and error state

---

## Phase 4 - Expense Views & Filtering

### TASK-011 - Expense Log View Tabs (Daily / Monthly / Yearly)
**Status:** `DONE`
**Description:** Add tab-based view switching on the expense log page. Each tab groups and summarizes expenses differently.
**Steps:**
- [x] Build filter button (Daily / Monthly / Yearly / Custom range selection) using Tailwind
- [x] Daily view: expenses grouped by day with daily totals
- [x] Monthly view: expenses grouped by month with monthly totals
- [x] Yearly view: expenses grouped by year with yearly totals
- [x] Each view shows total for all expenses and total per category
- [x] Handle empty states per view

---

### TASK-012 - Date Range Filter
**Status:** `DONE`
**Description:** Allow user to pick a custom date range and see expense logs with totals for all and per category.
**Steps:**
- [x] Add date range picker (start date / end date) - use Day.js for all date logic
- [x] Filter Firebase expense data by selected range
- [x] Show total for all expenses in range
- [x] Show breakdown total per category in range
- [x] Agree default date range with human before implementing

---

### TASK-013 - Category Monthly Totals View
**Status:** `DONE`
**Description:** A view showing total per category for a selected month range. Default shows the whole current year.
**Steps:**
- [x] Build month range selector
- [x] Query and group Firebase data by category for selected range
- [x] Display category totals (table or chart - ask human to decide)
- [x] Default to current full year on first load

---

## Phase 5 - Income

### TASK-014 - Monthly Income Entry
**Status:** `DONE`
**Description:** Allow user to log their monthly income. Stored separately from expenses.
**Firebase path:** `/expenses/users/{uid}/income/{YYYY-MM}/{incomeId}`
**Steps:**
- [x] Confirm data structure and path with human before writing any code
- [x] Build add/edit income UI (popup or inline - ask human)
- [x] Wire up Firebase read/write for income records
- [x] Show income entry on relevant views
- [x] Handle empty state (no income logged yet)

---

### TASK-015 - Monthly Income vs Expense View
**Status:** `DONE`
**Description:** A view showing each month's total income, total expense, and per-category breakdown side by side.
**Steps:**
- [x] Agree on layout with human (table vs cards vs chart)
- [x] Query income and expense data per month from Firebase
- [x] Calculate and show: total income, total expense, money left per month
- [x] Show per-category expense breakdown per month
- [x] Handle months with no income or no expenses logged

---

### TASK-016 - Month-by-Month Comparison
**Status:** `DONE`
**Description:** Allow user to compare two or more months side by side showing per-category totals, total income, total expense, and money left.
**Steps:**
- [x] Build month selector (pick 2 or more months)
- [x] Query data for all selected months from Firebase
- [x] Agree on comparison layout with human (columns per month)
- [x] Show per-category totals per month
- [x] Show total income, total expense, money left per month
- [x] Ask human if they want differences highlighted between months
- [x] Verify with real data on the Vercel preview (mobile and desktop)

**Agreed with human (2026-12-21):**
- New page at `/compare` with a "Compare" item in the sidebar (`src/pages/Compare/index.tsx`)
- Default months: last month and this month
- Up to 12 months at once, sorted oldest first (raised from 6 on 2026-12-23)
- Each column shows the change from the column to its left: red arrow when worse, green when better
- Only `$` amounts and active expenses are counted, the same as the Dashboard

---

## Phase 6 - Dashboard

### TASK-017 - Dashboard Page
**Status:** `DONE`
**Description:** Build the main dashboard as a summary overview. Built after data features so there is real data to display.
**Steps:**
- [x] Agree on dashboard layout and what to show with human
- [x] Show current month summary: total income, total expense, money left
- [x] Show spending breakdown by category (Nivo chart)
- [x] Show recent expenses (last 5-10)
- [x] Add quick-access add expense button
- [x] Handle empty state (new user with no data)
- [x] Verify on mobile and desktop

---

## Phase 7 - Polish & Quality

### TASK-018 - Empty & Loading States Audit
**Status:** `DONE` (done inside TASK-023, subtask 12.1: every data page has a loading skeleton and an empty message)
**Description:** Audit all pages for missing loading and empty states and implement consistently.
**Steps:**
- [x] List all missing loading states across every page
- [x] List all missing empty states across every page
- [x] Implement using consistent Tailwind components
- [x] Verify all async operations have visible feedback

---

### TASK-019 - Dark Mode
**Status:** `DONE`
**Description:** Add a light/dark toggle. User preference persists in localStorage.
**Steps:**
- [x] Set up Tailwind dark mode config — already wired via `@custom-variant dark` in `index.css`
- [x] Add toggle button to navigation or settings page — Sun/Moon button in AppShell header
- [x] Save and load preference from localStorage — handled in `src/context/ThemeContext.tsx`
- [x] Apply dark mode classes across all Tailwind components — all components use CSS variables; dark vars already defined in `index.css`
- [x] Verify dark mode on mobile and desktop

---

### TASK-020 - Bootstrap -> Tailwind Migration Completion
**Status:** `DONE`
**Description:** All new code uses Tailwind. Any remaining Bootstrap components are migrated when touched. By Phase 7 most should already be gone.
**Steps:**
- [x] Audit remaining Bootstrap usage after Phase 6 is complete
- [x] Migrate remaining components to Tailwind - one at a time with approval
- [x] Remove React Bootstrap from `package.json` once fully migrated

**Note:** Bootstrap is now only referenced inside `src/legacy/` (reference code, not part of the app). No active code uses it.

---

### TASK-022 - Number Mask Toggle
**Status:** `DONE`
**Description:** Add a privacy toggle to the app header. When masked (default), all currency amounts are blurred. When unmasked, amounts are visible. Preference is saved per user in Firebase.
**Firebase path:** `/expenses/users/{uid}/preferences/maskAmounts`
**Steps:**
- [x] Create `src/context/MaskContext.tsx` — masked state, toggleMask, read/write Firebase preference
- [x] Wrap app with `MaskProvider` in `src/main.tsx`
- [x] Add Eye/EyeOff button to AppShell header next to dark mode toggle
- [x] Create `src/components/MaskedAmount.tsx` — wraps any amount, applies `blur-sm select-none` when masked
- [x] Replace all currency amount displays across all pages with `MaskedAmount`
- [x] Verify masking works on Dashboard, Expenses, Income, and Category views

---

## Phase 8 - AI Analytics

### TASK-021 - AI Analytics Suggestion Page
**Status:** `NOT_STARTED`
**Description:** A dedicated page that sends aggregated spending data to the Anthropic API and returns saving suggestions per category.
**Steps:**
- [ ] Aggregate category totals only - never send raw records or personal data to the API
- [ ] Build prompt asking for saving suggestions based on category totals
- [ ] Call Anthropic API on user-triggered refresh only - not on every render
- [ ] Display suggestions clearly per category
- [ ] Handle loading, error, and empty states
- [ ] Add visible refresh button

---

## Phase 9 - UI Redesign

### TASK-023 - UI Redesign (new look, one-button add flow, separate currency totals)
**Status:** `DONE` (owner checked on phone and PC; merged into `main` on 2026-12-22)
**Description:** Replace the look and layout of every page and the way expenses are added, following the approved design. Includes fixing the current bugs first and absorbs TASK-018 (empty and loading states).
**PRD:** `.ai-rules/tasks/prd-ui-redesign.md`
**Task list:** `.ai-rules/tasks/tasks-prd-ui-redesign.md` (work through it with `/process-task-list`)
**Design:** `.ai-rules/design/design-spec.md` and `.ai-rules/design/screens/`
**Steps:** see the task list file; keep it up to date instead of duplicating steps here.

---

## Phase 10 - Spending limits

### TASK-024 - Daily and monthly spending limits
**Status:** `DONE` (merged into `main` on 2026-12-24)
**Description:** Optional daily and monthly spending limit per currency. Shows progress only; not a budget system.
**Steps:**
- [x] Save limits and a "Show on Home" switch in `preferences/limits` (switch off keeps the numbers)
- [x] Me -> Money -> "Spending limits" row with a summary; opens a window with a day and a month box per currency
- [x] Home (this month): Today and This month against the limits, and "Safe daily pace" (what is left of the monthly limit before today, over the days left including today)
- [x] Home (another month): that month against the monthly limit; nothing for a range
- [x] History: Day view against the daily limit, Month view against the monthly limit
- [x] Colours: blue under 80%, orange from 80%, red when over; amounts follow "Hide amounts"
- [x] Limits per month: set for a month; this month or later carries on until a later month sets its own; a finished month counts for that month only; old single values moved to December 2026
- [x] Tapping the limit bar on the money card opens the window on the month shown (was a "Change" link on a separate card)
- [x] Redesign: limits moved into the money card and stat tiles; the separate limits card removed (Home and History)
- [x] Owner checks on phone and PC (on production)

### TASK-025 - Add expense, History and money card polish (owner requests, 2026-12-24)
**Status:** `DONE` (merged into `main` on 2026-12-24)
**Description:** Small changes the owner asked for while using the app. Added to this list afterwards; each was planned or reported and approved in chat.
**Steps:**
- [x] Add expense: currency switch inside the amount box, before the amount
- [x] Add expense: list of the chosen day's expenses; Done goes to that day in History
- [x] Add expense: swipe the date row to change day
- [x] Add expense: two digits after the decimal point move the cursor to Name
- [x] Add expense: after a date change (arrows, swipe, calendar) the cursor goes back to Amount
- [x] Add expense: calendar chooses a day with one tap (no "Use" button)
- [x] History: Edit / Don't count / Delete buttons on PC windows 768-1023px wide with a mouse
- [x] "Leave out" renamed to "Don't count" everywhere, new icons, bigger swipe button, bottom message with Undo
- [x] Money card: "Spent" label, Income and Left / Over boxes
- [x] Docs: rules brought up to date (AI.md data paths, tooltip, "why" bug exception; scope; this list)
- [x] Owner checks on phone and PC (on production)

### TASK-026 - Choose currencies (owner request, 2026-12-25)
**Status:** `DONE` (merged into `main` on 2026-12-25)
**Description:** The user picks any currency, up to 3 at a time, instead of the fixed $, ៛, Ks. Plan approved in chat ("Build this plan. ask question for new user."). See DECISIONS, "Choose currencies".
**Steps:**
- [x] Money helpers use currency codes; old "$", "៛", "Ks" records read as USD, KHR, MMK
- [x] Currencies saved in preferences; existing users keep $, ៛, Ks
- [x] New user is asked once, with the device region's currency picked
- [x] Me → Currencies: add (search every currency), move up / down, remove; up to 3
- [x] Add expense / Add income, Home cards, History, Compare and Spending limits follow the user's currencies; a removed currency with money still shows
- [x] Owner checks on phone and PC (on production)

---

### TASK-027 - Remove the old legacy code (owner request, 2026-12-25)
**Status:** `DONE` (merged into `main` on 2026-12-25)
**Description:** Delete `src/legacy` (old React Bootstrap / Nivo pages, not used by the app) and every rule that only talked about it.
**Steps:**
- [x] Delete `src/legacy` and its line in `tsconfig.json`
- [x] Docs: AI.md, DECISIONS, PRODUCT_SCOPE and CLAUDE.md no longer talk about Bootstrap or legacy code

### TASK-028 - Phone hints: History swipe and more categories (owner request, 2026-12-25)
**Status:** `DONE` (merged into `main` on 2026-12-25)
**Description:** On phone, users could not tell that History rows swipe left (Don't count / Delete), or that Add expense has more categories to scroll. Plan approved in chat ("build with your plan").
**Steps:**
- [x] History (phone): the first row slides open for a moment and a line above the list says to swipe; both stop once the user has swiped a row
- [x] History: old hint at the bottom removed
- [x] Add expense (phone): "Category · 19" heading, fade and › / ‹ buttons on the category strip
- [ ] Owner checks on phone

---

### TASK-029 - History: tint the row being swiped (owner request, 2026-12-25)
**Status:** `DONE` (merged into `main` on 2026-12-25)
**Description:** On phone, the row that is being swiped, peeking or left open gets a light tint so it is clear which row moves.
**Steps:**
- [x] SwipeRow: the moving row strip gets a light-blue tint (`bg-highlight`), rounded corners and a faint ring; it fades back once closed
- [x] Checked in light and dark, with hidden amounts and with a not-counted row
- [ ] Owner checks on phone

---

### TASK-030 - Compare: filter By category with chips (owner request, 2026-12-25)
**Status:** `DONE` (merged into `main` on 2026-12-25)
**Description:** A "Filter" button in the By category heading opens wrapped category chips; choosing some shows only those categories. Nothing above By category changes.
**Steps:**
- [x] `src/pages/Compare/CategoryFilter.tsx`: Filter button (shows "Filter · N" when some are chosen) and chip panel ("All" + every category with spending, wrapped, no sideways scroll)
- [x] Compare: multi-select, list and bars show only the chosen categories, "Showing N of M categories · Show all" line, Escape closes, choices without spending are dropped
- [x] Checked on phone 360/390 and PC 1440, light and dark, with hidden amounts
- [ ] Owner checks on phone and PC

### TASK-031 - Browser tests in the repo (owner request, 2026-12-25)
**Status:** `DONE` (merged into `main` on 2026-12-25)
**Description:** The Playwright scripts used to check each change move from a private scratch folder into `tests/e2e/`, so the owner can see and run them.
**Steps:**
- [x] Scripts that check pass / fail (19), fake Firebase and a test server config (`npm run test:server`, port 5199)
- [x] README: how to run, what each script checks
- [x] Typecheck and lint skip the folder; screenshots not committed
- [x] Rules updated (CLAUDE.md, AI.md, task commands): tests live in `tests/e2e/`
- [x] README: step-by-step setup, running, reading results, problems, adding a test (owner request)
- [x] Lint error fixed: the unused Tailwind 3 `tailwind.config.js` removed (Tailwind 4 never read it; built CSS unchanged)

### TASK-032 - Home: limit ring, Top titles, category and title pages (owner request, 2026-12-25)
**Status:** `DONE` (merged into `main` on 2026-12-25)
**Description:** The money card shows the monthly limit as a ring. Under By category, a sideways row of cards shows each category's top title; tapping opens a new category page (By title / All) and a title page (each expense by date). Separate from History.
**Steps:**
- [x] Limit ring on the money card (replaces the limit bar)
- [x] Top titles row on Home; By category rows open the category page
- [x] Category page `/spending/:category` (By title / All, month nav, currency switch)
- [x] Title page `/spending/:category/title?name=` (expenses by date, tap opens the edit panel)
- [x] Browser tests `tests/e2e/ring.cjs`, `tests/e2e/titles.cjs`; related tests rerun
- [x] Docs: DECISIONS, HANDOFF, AI.md routes

### TASK-033 - Themes & Color (owner request, 2026-12-25)
**Status:** `PLANNED` (mockups in progress)
**Description:** 6 themes: Color (Blue / Violet / Plum), Forest, Christmas, New Year, Valentine, Thingyan; seasonal switching. Full plan and decisions: `.ai-rules/design/themes.md`.
**Steps:**
- [x] Plan written to the repo
- [x] Color preview (Blue / Violet / Plum) and Forest mockup approved
- [x] Owner answers: default theme for new users (Color · Blue)
- [x] Mockups: Christmas (all pages, light and dark)
- [x] Mockups: Forest Home redone as a painted deep forest (light and dark, 2026-12-26)
- [x] Mockups: Forest glass style chosen for light and dark, Home done (2026-12-28)
- [x] Mockups: Forest History, Compare, Me, Category in the glass style (light and dark, 2026-12-28)
- [x] Mockups: Forest popups and detail pages in the glass style (light and dark, 2026-12-28)
- [x] Mockups: New Year Home, light and dark, phone and PC (2026-12-28), guide `design/themes/newyear/IMPLEMENT.md`
- [x] New Year: built in the app by Duet, light and dark, phone and PC, every page (2026-12-28, on `new-ui`). Owner said to build it all without more drawings; owner's choices: purple and gold, light = daytime (balloons, confetti, clouds, no fireworks), dark = night with fireworks, one sun, no lanterns, year from the date
- [ ] Owner check of New Year on phone and PC (and `tests/e2e/theme.cjs` New Year checks, not run yet)
- [ ] Mockups: Valentine, Thingyan (one at a time)
- [x] Build base system, then themes (base + Christmas: TASK-034)
- [x] Build Forest (glass style) in the app, light and dark, from `design/themes/forest/IMPLEMENT.md` (2026-12-28, on `new-ui`)
- [ ] Owner check of Forest on phone and PC
- [ ] Tests `tests/e2e/theme.cjs` (Forest checks added 2026-12-28, not run yet: the build machine had no test browser); all tests rerun

---

### TASK-034 - Build theme base, Themes & Color page and Christmas theme (owner request, 2026-12-25)
**Status:** Merged into `main` (built by a separate agent in a git worktree, merged through `new-ui`; owner check on phone and PC still open)
**Description:** First build step of TASK-033. Plan and every approved Christmas mockup: `.ai-rules/design/themes.md` and `.ai-rules/design/themes/christmas/`.
Owner decisions for this step: Color · Blue is the default and must look exactly like today; only **Blue** and **Christmas** are built now; Forest, New Year, Valentine and Thingyan cards show "Coming soon" and cannot be picked; Violet and Plum come later (dark colors not designed yet).
**Steps:**
- [x] Theme base in `src/index.css` (theme × light/dark), hard-coded blues replaced by theme colors
- [x] Appearance saved in Firebase `preferences/appearance` and the browser; no flash of blue at start
- [x] Seasonal dates and overlap rule; Seasonal themes and Animations switches
- [x] Themes & Color page (two tabs) and the "Themes & Color" row on Me
- [x] Christmas theme on every page (light and dark), as in the mockups
- [x] Tests `tests/e2e/theme.cjs`; all tests rerun
- [x] Docs: DECISIONS, HANDOFF, AI.md routes, themes.md status

---

> Warning: Do not start a task that is not listed here without the user adding it first. If the user asks for something not in this file, ask them to add it before proceeding.




