# Browser tests (tests/e2e)

These scripts open the real app in a headless Chromium and use it like a person:
tap, type, swipe, and check what shows. They run on phone sizes (360 and 390px)
and PC sizes, in light and dark mode where it matters.

They never touch real data. The test server swaps Firebase for fake versions in
`mocks/` with sample expenses, income and limits for December 2026, and the date
is fixed to 22 December 2026. The fake data resets on every page load.

## Before you start (once per computer)

You need Node.js 20 or newer. Check with:

```bash
node --version
```

**Step 1.** Open a terminal in the project folder (the one with `package.json`).

**Step 2.** Install the app's packages, if you have not already:

```bash
npm install
```

**Step 3.** Install Playwright. It is not one of the app's packages, so `--no-save`
keeps `package.json` unchanged. Run this again after each `npm install`, which
removes it:

```bash
npm install --no-save playwright
```

**Step 4.** Download the browser Playwright uses (about 150 MB, once):

```bash
npx playwright install chromium
```

## Run the tests

**Step 1. Start the test server.** Keep this terminal open while you test:

```bash
npm run test:server
```

Wait until it prints `Local: http://localhost:5199/`. The test server runs the
app from `src/` with fake Firebase, so nothing is read from or saved to your real
data. You can open http://localhost:5199 in your own browser to look around; the
fake data comes back on every reload.

**Step 2. Open a second terminal** in the project folder.

**Step 3. Run one script.** For example, the History swipe hints:

```bash
node tests/e2e/hint.cjs
```

**Step 4. Read the result.** The last lines look like this:

```
no errors
41 passed, 0 failed
```

- `no errors` means the page showed no JavaScript errors. Otherwise it lists them.
- `N passed, M failed` counts the checks. Each failed check also prints a line
  starting with `FAIL` that says what was expected.
- Some scripts save screenshots in `tests/e2e/screenshots/` (not committed). Open
  them to see what the test saw.

**Step 5. Run more scripts.** Pick the ones for the part of the app you changed
(see the table below). To run every script one after another:

```bash
for f in tests/e2e/*.cjs; do echo "== $f"; node "$f" | tail -2; done
```

This takes about 15 to 20 minutes; `all.cjs` alone takes 5 to 8.

**Step 6. Stop the test server** with Ctrl+C in its terminal.

## When something goes wrong

- **`Cannot find module 'playwright'`:** do "Before you start", step 3, again.
- **`Executable doesn't exist` or a browser download message:** do step 4 again.
- **`connect ECONNREFUSED 127.0.0.1:5199` or a timeout at the start:** the test
  server is not running. Do "Run the tests", step 1, and wait for the `Local:` line.
- **`Port 5199 is in use`:** a test server is already running. Use it, or stop it first.
- **A check fails:** read its `FAIL` line, open the screenshots, and open
  http://localhost:5199 in your browser to try the same steps by hand. If the app
  changed on purpose (a new label, a moved button), update the check in the script.

## Add a test for a new feature

1. Copy the closest script, for example `dec.cjs` (short) or `hint.cjs` (phone
   swipes), to a new name such as `myfeature.cjs`.
2. Keep the top: the `ok()` helper, `chromium.launch()`, and
   `p.clock.setFixedTime(new Date('2026-12-22T10:00:00'))` so dates match the fake data.
3. Find things the way a user would: `p.getByRole('button', { name: 'Filter' })`,
   `p.getByText('…')`, `p.getByLabel('Amount')`.
4. Check what should be true with `ok(condition, 'what it means')`.
5. Try phone sizes (360 and 390px, `hasTouch: true, isMobile: true`) and PC
   (1440px), and dark mode with `colorScheme: 'dark'` where the look matters.
6. Keep the last two lines that print the errors and `N passed, M failed`.
7. Run it until it passes, then add a row for it to the table below.

The fake data is in `mocks/mock-db.ts` (`seed()`). The seeded look is Color · Blue
with Seasonal themes off (also put in the browser's storage), so scripts test the normal
look even though 22 December is in the Christmas window; `theme.cjs` turns Christmas on
itself, and `window.__freshDevice = true` starts with no saved look in the browser. A script can start with an
empty account (a new user) by running
`await p.addInitScript(() => { window.__emptyDb = true; })` before opening the page.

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
| `ring.cjs` | Home money card: monthly limit ring (%, colours, left / over pill, tap opens limits, hidden amounts, long Ks / ៛ amounts at 360px) |
| `rowtint.cjs` | History: the row being swiped is tinted |
| `swipe.cjs` | Swipe months and ranges on Home and History |
| `tab.cjs` | Add expense: Tab order and currency switch place |
| `theme.cjs` | Themes & Color: seasonal dates and overlaps, picking Christmas, saving (browser and Firebase), reload without a flash, Seasonal and Animations switches, reduced motion, "Coming soon" themes and colors, Color · Blue unchanged; Forest: picking it, no flash on reload, photo, glass cards, moss money card, glossy Add expense, clear strip behind the menu bar, fir branches never over text or buttons, History swipe actions hidden until a swipe |
| `autotheme.cjs` | Auto light / dark by the clock: light 6 AM to 6 PM and dark otherwise on a light or dark phone, no flash at start-up, Light and Dark stay fixed, live switch at 6 PM and 6 AM, Auto on the Me page, the demo keeps its own choice, status bar matches the app |
| `tip.cjs` | Hover tips (PC) |
| `titles.cjs` | Home "Top titles" row, the category page (By title / All, months, currency) and the title page; set `BASE` to use another test server port |
| `toast.cjs` | "Don't count" with the Undo message |
| `demo.cjs` | Demo mode: Try the demo and the `/demo` link, sample data on every page, adding an expense, every built theme, Leave demo and Sign in; safety: no Firebase call at all in the demo (the fake Firebase notes every call in `window.__fbCalls`), the signed-in person's saved choices untouched, no writing outside the demo account, the real database refusing if the demo switch is set |
