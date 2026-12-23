# PRD — UI Redesign (TASK-023)

Status: approved by the owner on 2026-12-22. Implementation not started.
Visual reference: `.ai-rules/design/design-spec.md` and the screen files in `.ai-rules/design/screens/`.
Task list: `.ai-rules/tasks/tasks-prd-ui-redesign.md`.

---

## 1. Overview

The owner does not like the current colors, theme, layout or dashboard. This redesign replaces the look and layout of every page and changes how expenses are added, so that:

- the app looks clean and modern enough that the owner wants to open it every day,
- adding a day's expenses is fast and can be done with one hand on an Android phone,
- the app looks right both on a phone and on a PC browser, in light and dark mode.

How the owner uses the app today (from the owner's own answers):

- Uses both a PC browser and an Android phone, and wants an app icon on the phone's home screen.
- Usually logs expenses later, when there is time, often several at once for one day.
- Uses `$`, `៛` and `Ks`, and wants each currency shown separately (no conversion).
- Never uses the note field.
- Uses the Ctrl+letter category shortcuts on PC.
- Uses both light and dark mode.
- Wants the amount mask (blur) kept on by default.
- Google sign-in is enough. Other people may use the app later by signing in with their own Google account.
- English only for now.

The look follows a reference dashboard the owner chose: light grey panels, white cards with large rounded corners, bold black headings, an electric-blue gradient "card", a violet line chart, a donut chart, an icon-only side menu on web, and outlined round icon buttons.

## 2. Goals

1. One single **Add expense** button opens one add panel. The user can add many expenses for one date without closing it, and sees each saved expense right away in the panel.
2. After closing the panel, the user sees the full list of that date.
3. The date in the add panel can be changed with ‹ › buttons (one day back or forward) and with a date picker.
4. Every total, chart and comparison shows each currency separately. `៛` and `Ks` are never left out.
5. Every main action can be reached with the thumb on a phone (bottom navigation, bottom Add button).
6. Light and dark themes both follow the design spec.
7. The app can be added to the Android home screen with its own icon and name.
8. The known bugs listed in section 9 are fixed.

## 3. User stories

- As a user, I want one Add expense button so I always know where to start.
- As a user, I want to keep adding expenses for the same day without the form closing, so I can catch up a whole day in one go.
- As a user, I want to see each expense appear in a list right after I save it, so I know it was saved and can remove a mistake at once.
- As a user, I want to jump to any date with a calendar, or step one day with ‹ ›, so I can fill in days I missed.
- As a user, I want the calendar to show which days have expenses and which have none, so I can see what I forgot.
- As a user, I want my `៛` and `Ks` spending counted in their own totals, so my numbers are honest.
- As a user, I want the app to look good in both light and dark mode.
- As a user, I want to open the app from an icon on my phone's home screen.

## 4. Functional requirements

### 4.1 Theme
1. Use the font **Onest** (Google Fonts) for the whole app, with a system sans-serif fallback.
2. Replace the color tokens in `src/index.css` with the light and dark values in the design spec. Keep the shadcn token names so existing components keep working.
3. Theme options: Light, Dark, Auto (follow the device). Keep saving the choice in `localStorage` as today (`ThemeContext`).

### 4.2 App shell and navigation
4. **Web (768px and wider):** icon-only menu rail on the left: Dashboard, History, Income, Compare, AI tips (Coming soon), Settings, user avatar at the bottom. Top bar on each page: page title or search, month/date control, Hide amounts button, Theme button, and the single **Add expense** button (blue).
5. **Phone (below 768px):** no hamburger menu. Bottom tab bar with 4 tabs: Home, History, Compare, Me. A large **Add expense** button sits above the tab bar on Home and History.
6. Income and Settings are reached from the **Me** tab on phone.
7. AI tips stays in the menu with a "Coming soon" label and opens the existing placeholder page (`/analytics`), restyled. No AI feature is built in this task.
8. Remove the sidebar "Quick Actions" block ("Add Income", "Review Trends").

### 4.3 Add expense panel (the most important part)
9. One component handles add and edit. Phone: full-screen sheet. Web: panel on the right side of the screen, with the page behind still visible. It is still a modal-style panel; there is no separate add route (see DECISIONS.md).
10. Top of the panel: ‹ button, date button (calendar icon + "Mon, 21 Dec 2026"), › button. ‹ and › move one day. The date button opens a date picker.
11. Date picker: month grid with ‹ › for months, Today and Yesterday shortcuts. Days that have expenses show a small blue dot. Past days with no expenses show a dashed outline. Future days are dimmed. A "Use <date>" button confirms.
12. Amount field (large) with a currency switch `$ / ៛ / Ks` beside it. The panel remembers the last currency used (save in `localStorage`); it does not reset to `$` after each save.
13. Name field is optional. If left empty, save the category name as the name.
14. Note is hidden behind a "+ Note" link. Existing notes are kept and shown when editing.
15. Category chips for all 13 categories from `src/utils/CategoryList.ts` (phone: two scrolling rows; web: wrapped). Keep the Ctrl+letter shortcuts on PC and show the letter on each chip.
16. Primary button "Add to <date>". Enter also saves on PC.
17. After a save: the new expense appears at the top of an "Added to <date>" list inside the panel, marked "Just added". The form clears, keeps the date, currency and category, and puts the cursor back in the amount field.
18. Each row in "Added to <date>" has a remove (×) button. Removing asks for no confirmation inside the panel because the row was just added; it must delete the Firebase record.
19. "Done" button and the close (×) button close the panel and show the full list of that date (Day view of History), with rows added in this session marked "New".
20. Edit opens the same panel filled in. Saving an edit must keep the record's current `active` value (see bugs).

### 4.4 Dashboard (Home)
21. Currency card stack: front card (blue gradient) shows `$` spent this period, income, money left. Cards for `៛` and `Ks` sit behind it; swipe (phone) or click (web) to bring one forward. `$` is always the front card.
22. Three small stats: Today, Average per day, Days left in the month.
23. Phone order: card stack → small stats → Today list → category donut. Web layout follows `Main.dc.html`.
24. Daily spending line chart (violet) for the selected month, with the change against the same days of the previous month (for example "12% more than Nov 1–21").
25. Category donut: top 3 categories + Others, for the currency of the front card.
26. Today list with an "All" link to History.
27. Round icon buttons under the card stack (web): Add income, Compare months, Pick a date, AI tips.
28. Remove from the dashboard: Savings rate, Largest expense, Income sources list (income sources move to the Income page).

### 4.5 History (replaces the Expenses page)
29. Route `/history`. Redirect `/expenses` to `/history` so old links still work.
30. Tabs: Day, Month, Year, Range. Date control: ‹ › plus a date/month picker button.
31. Summary: `$` spent (blue card), `៛` total, `Ks` total, top category, average per day.
32. Category filter chips with amounts; "All" chip first.
33. List grouped by day, newest first, each day with its totals per currency.
34. Web rows: category icon, category, name, amount, and outlined round buttons Edit / Count in totals / Delete. Phone rows: tap to edit; swipe left for Delete and Count in totals.
35. Rows not counted in totals are faded and labelled "Not counted".

### 4.6 Other pages
36. **Compare:** month chips (up to 12; was 6 until 2026-12-23) + "Add month". One card per month with income, spent, a progress bar and money left; the latest month uses the blue card. Category rows with one bar per month and the change from the month before (↑ red, ↓ green).
37. **Income:** month total card, list by month, "Add income" button on the page itself. The add income panel follows the add expense panel pattern (stays open, shows what was added).
38. **Me / Settings:** profile (name, "Signed in with Google"), Income, Compare months, Theme (Light / Dark / Auto), Hide amounts when the app opens, Add to home screen, Keyboard shortcuts (PC), Sign out.
39. **Login:** card-stack visual, headline, one "Continue with Google" button.
40. Every page gets proper loading (skeleton) and empty states (this absorbs TASK-018).

### 4.7 Charts
41. Replace Nivo with small hand-written SVG chart components (line chart and donut) that follow the design spec. Remove `@nivo/core` and `@nivo/line` from `package.json` once nothing uses them (ask before removing).

### 4.8 Home-screen app (PWA install only)
42. Add a web app manifest (name "Daily Expense", short name, theme color, icons 192 and 512) and a minimal service worker so Android Chrome offers "Add to home screen". No offline data: Firebase still needs a connection. Keep the PRODUCT_SCOPE rule "no offline support".

## 5. Non-goals

- No AI suggestions (TASK-021 stays separate).
- No budgets, limits or forecasts.
- No currency conversion.
- No new auth providers; Google only.
- No category create/rename/delete.
- No offline data or sync.
- No change to the Firebase data paths or record shape, apart from saving the category name as `name` when the name is empty.
- No Burmese or other language yet.

## 6. UI/UX considerations

- Follow `.ai-rules/design/design-spec.md` for every color, size, radius and spacing. The screen files in `.ai-rules/design/screens/` show each layout; read their inline styles for exact values.
- Tailwind CSS only. Put the theme values in CSS variables in `src/index.css` so light and dark switch by class.
- Touch targets at least 44px. Inputs at least 16px font on phone (stops zoom on Android/iOS).
- The phone layout must work at 360px wide.
- Keep `MaskedAmount` and the mask toggle; apply the blur to the new cards and charts too (chart axis shows "•••" when masked, as today).
- Respect reduced-motion settings for any animation.

## 7. Data considerations

- Expenses stay at `/expenses/users/{uid}/daily-expenses/{YYYY-MM-DD}/{expenseId}` with `name, amount, currency, category, date, note, active`.
- Income stays at `/expenses/users/{uid}/income/{YYYY-MM}/{incomeId}`.
- Mask preference stays at `/expenses/users/{uid}/preferences/maskAmounts`.
- Theme and last-used currency stay in `localStorage` (no new Firebase paths).
- The date picker needs to know which days of the shown month have expenses: one `orderByKey` query on `daily-expenses` for that month (same pattern as the Month view); use only the keys.
- All totals must be grouped by currency (`$`, `៛`, `Ks`) and must skip records where `active === false`.

## 8. Decisions made with the owner (2026-12-22)

1. Font: Onest.
2. `$` card is always in front; `៛` and `Ks` cards behind.
3. Phone Home shows the Today list above the category donut.
4. Empty name → save the category name as the name.
5. Note hidden behind "+ Note"; existing notes kept.
6. AI tips stays in the menu as "Coming soon".
7. Charts drawn with hand-written SVG; Nivo removed afterwards.
8. Add a manifest and a minimal service worker for the home-screen icon; no offline data.

## 9. Current bugs to fix (found by reading the code; not yet reproduced in the running app)

1. **`៛` and `Ks` are left out of every total.** `calcStats` in `src/pages/Expenses/index.tsx`, the Dashboard (`src/pages/Dashboard/index.tsx`, `DailyLineChart.tsx`, `Highlights.tsx`, `IncomeBreakdown.tsx`) and Compare (`src/pages/Compare/index.tsx`) only sum `currency === "$"`.
2. **Editing an expense turns it back on.** `src/components/AddExpenseModal.tsx` always writes `active: true` in the payload, so editing an expense that was excluded from totals includes it again.
3. **Average per day is wrong for past periods.** `calcStats` divides a past month by today's day number, a past year by the days passed in the current year, and Day/Range by 1.
4. **"vs last month" is unfair.** The Dashboard compares this month so far with the whole previous month, so early in a month it nearly always says "less".
5. **Currency resets to `$` after every save** in both `AddExpenseModal.tsx` and `AddIncomeModal.tsx`.
6. **Saving income gives no sign it worked.** `AddIncomeModal.tsx` clears the form and stays open with no message.
7. **The Income page has no add button**; income can only be added from the header or sidebar.
8. **Recent expenses on the same day show oldest first** (`RecentExpenses.tsx` sorts by date only).
9. **Toggle on records without an `active` field** writes `!undefined` = `true`, so the first tap changes nothing visible (only matters if old records were missed by the earlier backfill).
10. **Placeholder pages in the menu**: Analytics and Settings show "coming soon", and the sidebar "Review Trends" button does nothing.

## 10. Open questions

- None at the time of writing. Raise new ones with the owner before deciding.
