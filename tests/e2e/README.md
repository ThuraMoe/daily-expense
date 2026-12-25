# Browser tests (tests/e2e)

These scripts open the real app in a headless Chromium and use it like a person:
tap, type, swipe, and check what shows. They run on phone sizes (360 and 390px)
and PC sizes, in light and dark mode where it matters.

They never touch real data. The test server swaps Firebase for fake versions in
`mocks/` with sample expenses, income and limits for December 2026, and the date
is fixed to 22 December 2026. The fake data resets on every page load.

## How to run

1. Once: install Playwright and its browser (not part of the app's packages):

   ```bash
   npm install --no-save playwright
   ```

   ```bash
   npx playwright install chromium
   ```

2. Start the test server in one terminal (http://localhost:5199):

   ```bash
   npm run test:server
   ```

3. In another terminal, run one script, for example:

   ```bash
   node tests/e2e/hint.cjs
   ```

   Each script prints `N passed, M failed`, and a `FAIL …` line for each failed check.
   Screenshots go to `tests/e2e/screenshots/` (not committed).

Small changes run only the scripts for that area. Changes across the whole app
run all of them.

## What each script checks

| Script | Checks |
|---|---|
| `all.cjs` | The whole app on phone and PC: sign in, menus, Add expense panel, Home, History, Compare, Income, Me (the slowest one) |
| `card.cjs` | Home money card: Spent, Income and Left / Over boxes, monthly limit bar |
| `cmpfilter.cjs` | Compare: "Filter" in By category, wrapped category chips, filtered list |
| `cur.cjs` | Choose currencies: new user question, Me → Currencies, one currency, old records |
| `day.cjs` | History day view |
| `dec.cjs` | Add expense: two digits after the point move the cursor to Name |
| `dfocus.cjs` | Add expense: changing the date puts the cursor back in Amount |
| `hint.cjs` | Phone hints: History swipe line and row peek; category strip › ‹ buttons |
| `home.cjs` | Home stat tiles and layout |
| `hrow.cjs` | History row buttons at different window widths, mouse and touch |
| `inst.cjs` | Add expense calendar picks a day with one tap |
| `mask.cjs` | Hide amounts |
| `pm.cjs` | Spending limits set per month |
| `pswipe.cjs` | Add expense: swipe the date row to change day |
| `rowtint.cjs` | History: the row being swiped is tinted |
| `swipe.cjs` | Swipe months and ranges on Home and History |
| `tab.cjs` | Add expense: Tab order and currency switch place |
| `tip.cjs` | Hover tips (PC) |
| `toast.cjs` | "Don't count" with the Undo message |
