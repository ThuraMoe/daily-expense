# Product Scope - `daily-expense`

## What This App Is

`daily-expense` is a **personal expense tracking app** for a single authenticated user.
It is not a team tool, not a budgeting platform, and not a financial advisor.
Its job is simple: let a user log what they spent, when, and on what - then show it back to them in useful ways.

---

## What Users Can Do

- Sign in with Google via Firebase Authentication
- Try the app without signing in (demo): "Try the demo" on the login page or the `/demo` link opens the whole app with made-up sample data that stays in that browser tab only; nothing is saved and Firebase is never used (owner decision, 2026-12-29; see DECISIONS, "Demo mode")
- Log a new expense (amount, category, date, optional note)
- View a list of their past expenses
- Filter or browse expenses by date or category
- See a dashboard with summary analytics (totals, breakdowns by category, trends over time)
- Delete an expense they logged
- Edit an expense they logged
- Sign out

## Planned Features

- **Responsive on mobile browser** - the app must work well on mobile browsers, not just desktop
- **Add expense via popup** - the create expense form opens as a modal/popup, not a separate page
- **Expense log views** - user can view logs by Daily, Monthly, or Yearly tab, each showing total for all and per category
- **Date range filter** - user can pick a custom date range and see expense logs with totals for all and per category
- **Category monthly totals** - user can see total per category for a selected month range; default view shows the whole current year
- **Active/Inactive toggle per expense** - each expense has a toggle to include or exclude it from total calculations
- **AI analytics suggestion page** - AI-powered page that analyzes spending and suggests which categories to reduce for better savings
- **Monthly income** - user can log their monthly income
- **Monthly income vs expense view** - user can see each month's total income, total expense, and breakdown per category
- **Month-by-month comparison** - user can compare two or more months side by side, showing per-category totals, total income, total expense, and money left
- **Dark mode** - user can toggle between light and dark via a button in the app
- **Bootstrap -> Tailwind migration** - done; the old pages were deleted on 2026-12-25
- **Choose currencies (owner decision, 2026-12-25)** - any currency, up to 3 at a time, on Me → Currencies; a new user is asked once. No exchange rates: currencies are never added together
- **UI redesign (TASK-023)** - new look in light, dark and auto; one Add expense button with a panel that stays open for a chosen date; History, Compare, Income and Me pages restyled; totals per currency. See `.ai-rules/tasks/prd-ui-redesign.md`
- **Home-screen icon** - the web app can be installed on a phone or PC home screen (manifest + service worker)
- **"No internet" screen** - without internet the app still opens and clearly says it needs the internet; it closes by itself when the connection is back
- **Spending limits (owner decision, 2026-12-24)** - optional daily and monthly limit per currency, set per month on Me (a limit set for this month or later carries on until a later month sets its own; a limit set for a finished month counts for that month only). With "Show on Home" on, the money card shows a thin monthly limit bar, the Today tile shows today against the daily limit, and Days left shows a "Safe daily pace"; History shows the day or month against them inside its summary card. It only shows the numbers: nothing is blocked, and there are no reminders, budget categories or forecasts

---

## What Users Cannot Do

- Create, rename, or delete expense categories - categories are predefined and fixed
- See or access another user's data
- Use the app with their own data without signing in (only the demo, with sample data that is never saved)
- Export data
- Set budgets per category, or get blocked or reminded when over a limit (simple daily and monthly limits that only show progress are allowed, see Planned Features)
- Receive notifications or reminders
- See or add expenses offline (the app only shows a "No internet" screen)
- Bulk delete expenses
- Import expenses from CSV or bank

---

## What This App Will Never Have

These are explicitly out of scope. The AI must not build or suggest any of these:

**Auth**
- Email/password login
- Any OAuth provider other than Google

**Expenses**
- Bulk delete
- CSV or bank import

**Categories**
- User-created, renamed, or deleted categories
- Categories stored in Firebase

**Dashboard**
- Budget management (category budgets, envelopes, rollovers, alerts). Simple daily and monthly limits that only show progress are allowed
- Forecasting or predictions

**UI**
- Exchange rates or adding different currencies together

**Infrastructure**
- Data export
- Backend API or server layer
- Offline data (storing or syncing expenses on the device)

---

## What This App Is Not

- Not a multi-user or shared expense tool
- Not a bank integration or financial data aggregator
- Not a mobile app (web only; it can be installed to the home screen as a web app, see TASK-023)
- Not a backend service - frontend only, no server API

---

## Predefined Categories

Categories are fixed and defined in `src/utils/CategoryList.ts`. They are **not stored in Firebase** - they are local constants only.

A `src/pages/Category/CategoryList.tsx` screen exists in the codebase but does not currently persist anything to Firebase. Do not assume it does.

The AI must not add, remove, or rename categories without explicit instruction. Always reference `src/utils/CategoryList.ts` as the single source of truth for category data (19 categories since 2026-12-22; colors, icons and Ctrl shortcuts are in `src/utils/CategoryConfig.tsx`).

---

## Design Philosophy

- Simple over feature-rich
- Personal and private - one user, their own data
- Fast to use - logging an expense should take seconds
- No clutter - only show what the user needs

---

> Warning: If a feature request falls outside this scope, the AI must flag it and ask before proceeding. Do not silently expand the app's scope.
