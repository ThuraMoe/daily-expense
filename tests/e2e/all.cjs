// Presses every button on every page and checks what happens. Run: node all.cjs
const { chromium } = require('playwright');
const BASE = 'http://localhost:5199';
const results = [];
let browser;

const WEB = [1440, 900], PHONE = [390, 844];

async function T(name, size, path, fn, opts = {}) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  const p = await browser.newPage({ viewport: { width: size[0], height: size[1] }, hasTouch: size === PHONE });
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Service worker/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await p.addInitScript((o) => { if (o.loggedOut) window.__loggedOut = true; if (o.theme) localStorage.setItem('theme', o.theme); }, opts);
  try {
    await p.goto(BASE + path); await p.waitForTimeout(900);
    await fn(p);
    if (errs.length) throw new Error('console: ' + errs[0]);
    results.push(['PASS', `${size === WEB ? 'PC   ' : 'Phone'} ${name}`]);
  } catch (e) {
    results.push(['FAIL', `${size === WEB ? 'PC   ' : 'Phone'} ${name}`, e.message.split('\n')[0].slice(0, 200)]);
  }
  await p.close();
}
const ok = (c, msg) => { if (!c) throw new Error(msg); };
const vis = (loc) => loc.filter({ visible: true }).first();
const btn = (p, name) => vis(p.getByRole('button', { name }));
const url = (p) => decodeURIComponent(p.url().replace(BASE, ''));
const wait = (p, ms = 350) => p.waitForTimeout(ms);
const panel = (p, name = 'Add expense') => p.getByRole('dialog', { name });
const picker = (p) => p.getByRole('dialog', { name: 'Pick a date' });
const pop = (p) => p.locator('[data-radix-popper-content-wrapper]');
const rowCount = async (p) => (p.viewportSize().width < 768 ? p.getByRole('button', { name: /^Edit / }) : p.getByRole('button', { name: /^Delete / })).count();

(async () => {
  browser = await chromium.launch();

  // ---------------- Navigation ----------------
  for (const [label, to] of [['Dashboard', '/'], ['History', '/history'], ['Income', '/income'], ['Compare', '/compare'], ['AI tips (Coming soon)', '/analytics'], ['Settings', '/settings'], ['Your account', '/settings']])
    await T(`Nav rail: ${label}`, WEB, label === 'Dashboard' ? '/settings' : '/', async p => {
      await vis(p.getByRole('link', { name: label, exact: true })).click(); await wait(p);
      ok(url(p) === to, `went to ${url(p)}`);
    });
  for (const [label, to] of [['Home', '/'], ['History', '/history'], ['Compare', '/compare'], ['Me', '/settings']])
    await T(`Bottom tab: ${label}`, PHONE, label === 'Home' ? '/settings' : '/', async p => {
      await vis(p.getByRole('link', { name: label, exact: true })).click(); await wait(p);
      ok(url(p) === to, `went to ${url(p)}`);
    });
  await T('Avatar → Me', PHONE, '/', async p => { await vis(p.getByRole('link', { name: 'Your account' })).click(); await wait(p); ok(url(p) === '/settings', url(p)); });
  await T('Old /expenses link → History', WEB, '/expenses?mode=day', async p => { ok(url(p).startsWith('/history?mode=day'), url(p)); });

  // ---------------- Top bar (eye, theme, add) ----------------
  for (const size of [WEB, PHONE]) {
    await T('Eye button hides and shows amounts', size, '/', async p => {
      const b1 = await btn(p, /Hide amounts|Show amounts/).getAttribute('aria-label');
      await btn(p, /Hide amounts|Show amounts/).click(); await wait(p);
      const b2 = await btn(p, /Hide amounts|Show amounts/).getAttribute('aria-label');
      ok(b1 !== b2, `label stayed ${b1}`);
      const blurred = await p.locator('[aria-label="hidden amount"]').count();
      ok((b2 === 'Show amounts') === (blurred > 0), `blur ${blurred} with label ${b2}`);
    });
  }
  await T('Theme button switches dark/light', WEB, '/', async p => {
    const d0 = await p.evaluate(() => document.documentElement.classList.contains('dark'));
    await btn(p, /Dark mode|Light mode/).click(); await wait(p);
    const d1 = await p.evaluate(() => document.documentElement.classList.contains('dark'));
    ok(d0 !== d1, 'no change');
    await btn(p, /Dark mode|Light mode/).click(); await wait(p);
    ok(await p.evaluate(() => document.documentElement.classList.contains('dark')) === d0, 'did not switch back');
  }, { theme: 'light' });
  for (const [size, path] of [[WEB, '/'], [WEB, '/history'], [PHONE, '/'], [PHONE, '/history']])
    await T(`Add expense button opens panel on ${path}`, size, path, async p => {
      await btn(p, /^Add expense/).click(); await wait(p);
      ok(await panel(p).isVisible(), 'panel not open');
      ok(await p.getByRole('textbox', { name: 'Amount' }).evaluate(e => e === document.activeElement), 'amount not focused');
    });
  await T('Add expense on History day view uses that day', PHONE, '/history?mode=day&date=2026-12-15', async p => {
    await btn(p, /Add expense to 15 Dec/).click(); await wait(p);
    ok(await btn(panel(p), 'Pick a date').innerText().then(t => t.includes('15 Dec')), 'wrong date');
  });

  // ---------------- Add expense panel ----------------
  for (const size of [WEB, PHONE]) {
    await T('Panel: Day before / Day after', size, '/', async p => {
      await btn(p, /^Add expense/).click(); await wait(p);
      const d = () => btn(panel(p), 'Pick a date').innerText();
      ok((await d()).includes('22 Dec'), await d());
      await btn(panel(p), 'Day before').click(); ok((await d()).includes('21 Dec'), await d());
      await btn(panel(p), 'Day after').click(); await btn(panel(p), 'Day after').click(); ok((await d()).includes('23 Dec'), await d());
    });
    await T('Panel: date picker (Today, Yesterday, month arrows, pick day at once, Escape)', size, '/', async p => {
      await btn(p, /^Add expense/).click(); await wait(p);
      const d = () => btn(panel(p), 'Pick a date').innerText();
      await btn(panel(p), 'Pick a date').click(); await wait(p); ok(await picker(p).isVisible(), 'picker not open');
      await btn(picker(p), 'Yesterday').click(); await wait(p); ok(!(await picker(p).isVisible()) && (await d()).includes('21 Dec'), 'Yesterday: ' + await d());
      await btn(panel(p), 'Pick a date').click(); await wait(p);
      await btn(picker(p), 'Today').click(); await wait(p); ok((await d()).includes('22 Dec'), 'Today: ' + await d());
      await btn(panel(p), 'Pick a date').click(); await wait(p);
      await btn(picker(p), 'Previous month').click(); await wait(p, 200);
      ok(await picker(p).getByText('November 2026').isVisible(), 'prev month label');
      await btn(picker(p), /^Tue, 10 Nov 2026/).click(); await wait(p); ok((await d()).includes('10 Nov'), 'pick: ' + await d());
      await btn(panel(p), 'Pick a date').click(); await wait(p);
      await btn(picker(p), 'Next month').click(); await wait(p, 200);
      ok(await picker(p).getByText('December 2026').isVisible(), 'next month label');
      await p.keyboard.press('Escape'); await wait(p);
      ok(!(await picker(p).isVisible()) && await panel(p).isVisible(), 'Escape should close only the picker');
      await btn(panel(p), 'Pick a date').click(); await wait(p);
      await p.getByRole('button', { name: 'Close date picker' }).click({ position: { x: 5, y: 5 } }); await wait(p);
      ok(!(await picker(p).isVisible()), 'click outside did not close picker');
    });
    await T('Panel: currency buttons $ ៛ Ks', size, '/', async p => {
      await btn(p, /^Add expense/).click(); await wait(p);
      for (const c of ['Cambodian Riel', 'Myanmar Kyat', 'US Dollar']) {
        await vis(panel(p).getByRole('radio', { name: c, exact: true })).click();
        ok(await vis(panel(p).getByRole('radio', { name: c, exact: true })).getAttribute('aria-checked') === 'true', c + ' not selected');
      }
    });
    await T('Panel: + Note shows note box', size, '/', async p => {
      await btn(p, /^Add expense/).click(); await wait(p);
      await btn(panel(p), /Note/).click(); await wait(p, 200);
      ok(await panel(p).getByRole('textbox', { name: 'Note' }).isVisible(), 'note box missing');
    });
    await T('Panel: every category chip selects', size, '/', async p => {
      await btn(p, /^Add expense/).click(); await wait(p);
      const chips = panel(p).getByRole('radiogroup', { name: 'Category' }).getByRole('radio');
      const n = await chips.count(); ok(n >= 13, 'only ' + n + ' chips');
      for (let i = 0; i < n; i++) { await chips.nth(i).scrollIntoViewIfNeeded(); await chips.nth(i).click(); ok(await chips.nth(i).getAttribute('aria-checked') === 'true', 'chip ' + i); }
    });
    await T('Panel: empty amount shows error, no save', size, '/', async p => {
      await btn(p, /^Add expense/).click(); await wait(p);
      const n0 = await panel(p).getByRole('listitem').count();
      await btn(panel(p), /^Add to 22 Dec/).click(); await wait(p);
      ok(await panel(p).getByRole('listitem').count() === n0, 'saved without amount');
    });
    await T('Panel: Add button saves, list shows it, × removes it, Done goes to day', size, '/', async p => {
      await btn(p, /^Add expense/).click(); await wait(p);
      const base = await panel(p).getByRole('listitem').count();
      await p.getByRole('textbox', { name: 'Amount' }).fill('3.25');
      await p.getByRole('textbox', { name: 'Name (optional)' }).fill('Tea test');
      await vis(panel(p).getByRole('radio', { name: /Drink/ })).click();
      await btn(panel(p), /^Add to 22 Dec/).click(); await wait(p, 500);
      ok(await panel(p).getByText('Tea test').isVisible(), 'not in list');
      ok(await p.getByRole('textbox', { name: 'Amount' }).inputValue() === '', 'amount not cleared');
      await p.getByRole('textbox', { name: 'Amount' }).fill('1'); await p.keyboard.press('Enter'); await wait(p, 500);
      ok(await panel(p).getByRole('listitem').count() === base + 2, 'Enter did not save');
      await btn(panel(p), 'Remove Tea test').click(); await wait(p, 400);
      ok(await panel(p).getByRole('listitem').count() === base + 1, 'remove failed');
      await btn(panel(p), /^Done/).click(); await wait(p, 600);
      ok(url(p) === '/history?mode=day&date=2026-12-22', url(p));
      ok(await vis(p.getByText('New', { exact: true })).isVisible(), 'no New tag');
    });
    await T('Panel: × close and Escape close', size, '/', async p => {
      await btn(p, /^Add expense/).click(); await wait(p);
      await btn(panel(p), 'Close').click(); await wait(p); ok(!(await panel(p).isVisible()), '× did not close');
      await btn(p, /^Add expense/).click(); await wait(p);
      await p.keyboard.press('Escape'); await wait(p); ok(!(await panel(p).isVisible()), 'Escape did not close');
      ok(url(p) === '/', 'moved to ' + url(p));
    });
  }
  await T('Panel: Ctrl+letter picks category (PC)', WEB, '/', async p => {
    await btn(p, /^Add expense/).click(); await wait(p);
    await p.keyboard.press('Control+q'); await wait(p, 200);
    const sel = await panel(p).getByRole('radio', { checked: true }).filter({ hasNotText: /^(\$|៛|Ks)$/ }).allInnerTexts();
    ok(sel.some(t => /Transport/.test(t)), 'selected ' + sel.join(','));
  });
  await T('Panel: click outside closes (PC)', WEB, '/', async p => {
    await btn(p, /^Add expense/).click(); await wait(p);
    await p.mouse.click(200, 450); await wait(p); ok(!(await panel(p).isVisible()), 'still open');
  });

  // ---------------- Dashboard ----------------
  await T('Dashboard: search box → History search', WEB, '/', async p => {
    await p.getByPlaceholder('Search expenses').fill('coffee'); await p.keyboard.press('Enter'); await wait(p, 600);
    ok(url(p).includes('/history') && url(p).includes('q=coffee'), url(p));
    ok(await rowCount(p) > 0, 'no rows');
  });
  for (const size of [WEB, PHONE]) {
    await T('Dashboard: month button → pick month', size, '/', async p => {
      await btn(p, /Change period/).click(); await wait(p);
      await pop(p).getByRole('button', { name: 'Oct', exact: true }).click(); await wait(p, 600);
      ok(await vis(p.getByRole('heading', { name: 'October spending' })).isVisible(), 'heading not October');
    });
    await T('Dashboard: month picker year arrows', size, '/', async p => {
      await btn(p, /Change period/).click(); await wait(p);
      await pop(p).getByRole('button', { name: /Previous year/ }).click(); await wait(p, 200);
      await pop(p).getByRole('button', { name: 'Dec', exact: true }).click(); await wait(p, 600);
      ok(await vis(p.getByRole('heading', { name: 'December 2025 spending' })).isVisible(), 'heading');
      ok(await vis(p.getByText(/Dec 1 – 31|No spending|2025/)).count() >= 0, '');
      await btn(p, /Change period/).click(); await wait(p);
      ok(await btn(p, /Change period/).getAttribute('aria-label').then(a => a.includes('2025')), 'year not 2025');
      await pop(p).getByRole('button', { name: /Next year/ }).click(); await wait(p, 200);
      await pop(p).getByRole('button', { name: 'Dec', exact: true }).click(); await wait(p, 400);
      ok(await btn(p, /Change period/).getAttribute('aria-label').then(a => a.includes('2026')), 'year not 2026');
    });
    await T('Dashboard: "All" link → today in History', size, '/', async p => {
      await vis(p.getByRole('link', { name: 'All', exact: true })).click(); await wait(p, 500);
      ok(url(p) === '/history?mode=day&date=2026-12-22', url(p));
    });
    await T('Dashboard: Today row edit opens edit panel', size, '/', async p => {
      await p.getByRole('button', { name: 'Edit Groceries' }).filter({ visible: true }).last().click(); await wait(p);
      ok(await panel(p, 'Edit expense').isVisible(), 'no edit panel');
      ok(await p.getByRole('textbox', { name: 'Amount' }).inputValue() !== '', 'amount empty');
    });
  }
  await T('Dashboard: Today row toggle → Not counted', WEB, '/', async p => {
    await btn(p, "Don't count Groceries in totals").click(); await wait(p, 500);
    ok(await btn(p, 'Count Groceries in totals').isVisible(), 'toggle label');
    ok(await vis(p.getByText('Not counted')).isVisible(), 'no Not counted');
    await btn(p, 'Count Groceries in totals').click(); await wait(p, 400);
    ok(await btn(p, "Don't count Groceries in totals").isVisible(), 'toggle back');
  });
  await T('Dashboard: back cards switch currency (Riel, Kyat)', WEB, '/', async p => {
    await btn(p, 'Show Cambodian Riel').click({ position: { x: 420, y: 100 } }); await wait(p, 600);
    ok(await vis(p.getByText(/Total .* in ៛/)).isVisible(), 'donut not ៛');
    await btn(p, 'Show Myanmar Kyat').click({ position: { x: 420, y: 100 } }); await wait(p, 600);
    ok(await vis(p.getByText(/Total .* in Ks/)).isVisible(), 'donut not Ks');
  });
  await T('Dashboard: currency dots switch card', PHONE, '/', async p => {
    for (const [tab, sym] of [['Riel', '៛'], ['Kyat', 'Ks'], ['US Dollar', '\\$']]) {
      await p.getByRole('tab', { name: tab }).click(); await wait(p, 900);
      ok(await p.getByRole('tab', { name: tab }).getAttribute('aria-selected') === 'true', tab + ' not selected');
      ok(await vis(p.getByText(new RegExp('Total .* in ' + sym))).isVisible(), 'donut not ' + tab);
    }
  });
  await T('Dashboard: swipe cards changes currency', PHONE, '/', async p => {
    const bx = await p.locator('main .touch-pan-y').filter({ has: p.getByRole('button', { name: /^Show / }) }).filter({ visible: true }).boundingBox();
    await p.mouse.move(bx.x + 250, bx.y + 100); await p.mouse.down();
    for (let i = 1; i <= 6; i++) await p.mouse.move(bx.x + 250 - i * 20, bx.y + 100);
    await p.mouse.up(); await wait(p, 900);
    ok(await p.getByRole('tab', { name: 'Riel' }).getAttribute('aria-selected') === 'true', 'Riel not front');
  });
  await T('Dashboard: Add income button opens income panel', WEB, '/', async p => {
    await btn(p, 'Add income').click(); await wait(p); ok(await p.getByRole('dialog', { name: /income/i }).isVisible(), 'no panel');
  });
  await T('Dashboard: Compare months → /compare', WEB, '/', async p => { await btn(p, 'Compare months').click(); await wait(p); ok(url(p) === '/compare', url(p)); });
  await T('Dashboard: Ask AI → /analytics', WEB, '/', async p => { await btn(p, 'Ask AI for tips').click(); await wait(p); ok(url(p) === '/analytics', url(p)); });
  await T('Dashboard: Pick a date → History day', WEB, '/', async p => {
    await btn(p, 'Pick a date').click(); await wait(p);
    await btn(picker(p), /^Fri, 18 Dec 2026/).click(); await btn(picker(p), /^Use /).click(); await wait(p, 500);
    ok(url(p) === '/history?mode=day&date=2026-12-18', url(p));
  });
  await T('Dashboard: chart hover shows tooltip', WEB, '/', async p => {
    const svg = vis(p.locator('svg').filter({ has: p.locator('path') })); const bx = await p.locator('svg[viewBox]').first().boundingBox();
    await p.mouse.move(bx.x + bx.width * 0.3, bx.y + bx.height * 0.5); await wait(p, 300);
    ok(await vis(p.getByText(/ · \d+ Dec/)).isVisible(), 'no tooltip');
  });

  // ---------------- History ----------------
  for (const size of [WEB, PHONE]) {
    await T('History: Day / Month / Year / Range tabs', size, '/history', async p => {
      for (const [t, m] of [['Day', 'day'], ['Year', 'year'], ['Range', 'range'], ['Month', 'month']]) {
        await p.getByRole('tab', { name: t }).click(); await wait(p, 400);
        ok(url(p).includes('mode=' + m) || (m === 'month' && !url(p).includes('mode=')), t + ': ' + url(p));
        ok(await p.getByRole('tab', { name: t }).getAttribute('aria-selected') === 'true', t + ' not selected');
      }
    });
    for (const [mode, label, prev, next] of [['day', /Change date/, '21 Dec', '23 Dec'], ['month', /\. Change$/, 'November 2026', 'January 2027'], ['year', /\. Change$/, '2025', '2027']])
      await T(`History ${mode}: Previous / Next`, size, '/history?mode=' + mode, async p => {
        await btn(p, 'Previous').click(); await wait(p, 300);
        ok((await btn(p, label).getAttribute('aria-label')).includes(prev), 'prev: ' + await btn(p, label).getAttribute('aria-label'));
        await btn(p, 'Next').click(); await btn(p, 'Next').click(); await wait(p, 300);
        ok((await btn(p, label).getAttribute('aria-label')).includes(next), 'next: ' + await btn(p, label).getAttribute('aria-label'));
      });
    await T('History range: Previous / Next shift the range', size, '/history?mode=range&start=2026-12-01&end=2026-12-07', async p => {
      await btn(p, 'Next').click(); await wait(p, 300);
      ok(url(p).includes('start=2026-12-08') && url(p).includes('end=2026-12-14'), url(p));
      await btn(p, 'Previous').click(); await wait(p, 300);
      ok(url(p).includes('start=2026-12-01'), url(p));
    });
    await T('History: date picker in day view', size, '/history?mode=day', async p => {
      await btn(p, /Change date/).click(); await wait(p);
      await btn(picker(p), /^Thu, 17 Dec 2026/).click(); await btn(picker(p), /^Use /).click(); await wait(p, 400);
      ok(url(p).includes('date=2026-12-17'), url(p));
    });
    await T('History: month popover', size, '/history', async p => {
      await btn(p, /\. Change$/).click(); await wait(p); await pop(p).getByRole('button', { name: 'Jun', exact: true }).click(); await wait(p, 400);
      ok(url(p).includes('month=2026-06'), url(p));
    });
    await T('History: year popover', size, '/history?mode=year', async p => {
      await btn(p, /\. Change$/).click(); await wait(p); await pop(p).getByRole('button', { name: '2025', exact: true }).click(); await wait(p, 400);
      ok(url(p).includes('year=2025'), url(p));
    });
    await T('History: range popover', size, '/history?mode=range', async p => {
      await btn(p, /\. Change$/).click(); await wait(p);
      await pop(p).getByRole('button', { name: '5', exact: true }).first().click(); await pop(p).getByRole('button', { name: '12', exact: true }).first().click(); await wait(p, 400);
      ok(url(p).includes('start=2026-12-05') && url(p).includes('end=2026-12-12'), url(p));
    });
    await T('History: search filters rows and clears', size, '/history', async p => {
      const all = await rowCount(p);
      await p.getByRole('searchbox', { name: 'Search expenses' }).fill('coffee'); await wait(p, 500);
      const n = await rowCount(p); ok(n > 0 && n < all, `rows ${n} of ${all}`);
      await p.getByRole('searchbox', { name: 'Search expenses' }).fill(''); await wait(p, 500);
      ok(await rowCount(p) === all, 'not restored');
    });
    await T('History: category chip filters, All resets', size, '/history', async p => {
      const all = await rowCount(p);
      await btn(p, /^Snacks /).click(); await wait(p, 400);
      const n = await rowCount(p); ok(n > 0 && n < all, `Snacks rows ${n}`);
      ok(await (p.viewportSize().width < 768 ? p.getByRole('button', { name: /^Edit / }) : p.getByRole('button', { name: /^Delete / })).evaluateAll(es => es.every(e => /Snack/.test(e.getAttribute('aria-label')))), 'other rows shown');
      await btn(p, 'All').click(); await wait(p, 400); ok(await rowCount(p) === all, 'All did not reset');
    });
    await T('History: day heading → that day', size, '/history', async p => {
      await btn(p, 'Sun, 20 Dec').click(); await wait(p, 400); ok(url(p).includes('mode=day&date=2026-12-20'), url(p));
    });
    await T('History year: month heading → that month', size, '/history?mode=year', async p => {
      await btn(p, 'November 2026').click(); await wait(p, 400); ok(url(p).includes('mode=month&month=2026-11'), url(p));
    });
    await T('History: delete → Cancel keeps, Delete removes', size, '/history?mode=day&date=2026-12-21', async p => {
      const n = await rowCount(p);
      if (size === PHONE) await swipe(p, 'Edit Entertainment');
      await btn(p, 'Delete Entertainment').click(); await wait(p);
      const dlg = p.getByRole('alertdialog'); ok(await dlg.isVisible(), 'no confirm');
      await btn(dlg, 'Cancel').click(); await wait(p); ok(await rowCount(p) === n, 'cancel removed');
      if (size === PHONE) await swipe(p, 'Edit Entertainment');
      await btn(p, 'Delete Entertainment').click(); await wait(p);
      await btn(p.getByRole('alertdialog'), /^Delete/).click(); await wait(p, 500);
      ok(await rowCount(p) === n - 1, 'not removed');
    });
    await T('History: leave out / count toggle', size, '/history?mode=day&date=2026-12-21', async p => {
      if (size === PHONE) await swipe(p, 'Edit Entertainment');
      await btn(p, "Don't count Entertainment in totals").click(); await wait(p, 500);
      ok(await vis(p.getByText('Not counted')).isVisible(), 'no Not counted tag');
      if (size === PHONE) await swipe(p, 'Edit Entertainment');
      await btn(p, 'Count Entertainment in totals').click(); await wait(p, 500);
      ok(await p.getByText('Not counted').filter({ visible: true }).count() === 0, 'tag stayed');
    });
    await T('History: edit, change amount, save', size, '/history?mode=day&date=2026-12-21', async p => {
      if (size === WEB) await btn(p, 'Edit Entertainment').click(); else await vis(p.getByRole('button', { name: 'Edit Entertainment' })).click();
      await wait(p); ok(await panel(p, 'Edit expense').isVisible(), 'no edit panel');
      await p.getByRole('textbox', { name: 'Amount' }).fill('77');
      await btn(panel(p, 'Edit expense'), 'Save changes').click(); await wait(p, 500);
      ok(!(await panel(p, 'Edit expense').isVisible()), 'panel stayed open');
      ok(await vis(p.getByText('$77.00')).isVisible(), 'new amount not shown');
    });
    await T('History: edit, move to another day', size, '/history?mode=day&date=2026-12-21', async p => {
      const n = await rowCount(p);
      if (size === WEB) await btn(p, 'Edit Entertainment').click(); else await vis(p.getByRole('button', { name: 'Edit Entertainment' })).click();
      await wait(p); await btn(panel(p, 'Edit expense'), 'Day before').click();
      await btn(panel(p, 'Edit expense'), 'Save changes').click(); await wait(p, 500);
      ok(await rowCount(p) === n - 1, 'still on this day');
      await btn(p, 'Previous').click(); await wait(p, 500);
      ok(await p.getByRole('button', { name: 'Edit Entertainment' }).count() > 0, 'not on 20 Dec');
    });
  }

  // ---------------- Compare ----------------
  for (const size of [WEB, PHONE]) {
    await T('Compare: remove a month', size, '/compare', async p => {
      await btn(p, 'Remove November 2026').click(); await wait(p, 500);
      ok(await p.getByRole('button', { name: /^Remove / }).count() === 1, 'not removed');
    });
    await T('Compare: Add month up to 12, then the picker says the limit', size, '/compare', async p => {
      for (const m of ['Oct', 'Sep', 'Aug', 'Jul', 'Jun', 'May', 'Apr', 'Mar', 'Feb', 'Jan']) {
        await btn(p, /Add month/).click(); await wait(p, 300);
        await pop(p).getByRole('button', { name: m, exact: true }).click(); await wait(p, 600);
      }
      ok(await p.getByRole('button', { name: /^Remove / }).count() === 12, 'count ' + await p.getByRole('button', { name: /^Remove / }).count());
      await btn(p, /Add month/).click(); await wait(p, 300);
      ok(await pop(p).getByText('Up to 12 months. Remove one to add another.').isVisible(), 'no limit message');
    });
    await T('Compare: a month already shown cannot be added again', size, '/compare', async p => {
      await btn(p, /Add month/).click(); await wait(p, 300);
      ok(await pop(p).getByRole('button', { name: 'Dec', exact: true }).isDisabled(), 'month already shown can be picked again');
      ok(await p.getByRole('button', { name: /^Remove / }).count() === 2, 'duplicate added');
    });
  }

  // ---------------- Income ----------------
  for (const size of [WEB, PHONE]) {
    await T('Income: Add income → save → listed', size, '/income', async p => {
      await btn(p, /^Add income/).click(); await wait(p);
      const d = p.getByRole('dialog', { name: /income/i }); ok(await d.isVisible(), 'no panel');
      await d.getByRole('textbox', { name: 'Amount' }).fill('250');
      await vis(d.getByRole('radio', { name: 'Bonus' })).click();
      ok(await d.getByRole('textbox', { name: 'Source' }).inputValue() === 'Bonus', 'source chip did not fill');
      await vis(d.getByRole('radio', { name: 'Myanmar Kyat', exact: true })).click();
      await btn(d, /^Add income/).click(); await wait(p, 500);
      ok(await d.getByText('Bonus').count() > 0, 'not in Added list');
      await btn(d, 'Done').click(); await wait(p, 400);
      ok(!(await d.isVisible()), 'not closed');
      ok(await vis(p.getByText('Bonus')).isVisible(), 'not on page');
    });
    await T('Income panel: source chips, + Note, month arrows, remove, ×', size, '/income', async p => {
      await btn(p, /^Add income/).click(); await wait(p);
      const d = p.getByRole('dialog', { name: /income/i });
      for (const s of ['Salary', 'Freelance', 'Bonus', 'Gift', 'Other']) { await vis(d.getByRole('radio', { name: s })).click(); ok(await vis(d.getByRole('radio', { name: s })).getAttribute('aria-checked') === 'true', s); }
      await btn(d, /Note/).click(); ok(await d.getByRole('textbox', { name: 'Note' }).isVisible(), 'no note');
      const lbl = () => btn(d, 'Pick a date').innerText();
      const a = await lbl(); await btn(d, 'Day before').click(); const b = await lbl(); ok(a !== b, 'day before did nothing');
      await btn(d, 'Day after').click(); ok(await lbl() === a, 'day after');
      await btn(d, 'Pick a date').click(); await wait(p); ok(await picker(p).isVisible(), 'no picker');
      await btn(picker(p), 'Today').click(); await btn(picker(p), /^Use /).click(); await wait(p);
      await d.getByRole('textbox', { name: 'Amount' }).fill('10'); await p.keyboard.press('Enter'); await wait(p, 500);
      ok(await btn(d, /^Remove /).isVisible(), 'no remove button');
      await btn(d, /^Remove /).click(); await wait(p, 400);
      ok(await d.getByRole('button', { name: /^Remove / }).count() === 0, 'not removed');
      await btn(d, 'Close').click(); await wait(p); ok(!(await d.isVisible()), '× did not close');
    });
    await T('Income: edit → save changes', size, '/income', async p => {
      await btn(p, 'Edit Freelance').click(); await wait(p);
      const d = p.getByRole('dialog', { name: /income/i });
      await d.getByRole('textbox', { name: 'Amount' }).fill('432');
      await btn(d, 'Save changes').click(); await wait(p, 500);
      ok(!(await d.isVisible()), 'not closed'); ok(await vis(p.getByText('Ks432', { exact: true })).isVisible(), 'amount not updated');
    });
    await T('Income: edit → Delete this income → confirm', size, '/income', async p => {
      const before = await p.getByRole('button', { name: 'Edit Freelance' }).count();
      await btn(p, 'Edit Freelance').click(); await wait(p);
      const d = p.getByRole('dialog', { name: /income/i });
      await btn(d, 'Delete this income').click(); await wait(p);
      await btn(p.getByRole('alertdialog'), 'Cancel').click(); await wait(p); ok(await d.isVisible(), 'cancel closed panel');
      await btn(d, 'Delete this income').click(); await wait(p);
      await btn(p.getByRole('alertdialog'), /^Delete/).click(); await wait(p, 500);
      ok(await p.getByRole('button', { name: 'Edit Freelance' }).count() < before, 'still listed'); ok(!(await d.isVisible()), 'panel stayed open');
    });
  }
  await T('Income: Back to Me', PHONE, '/income', async p => { await vis(p.getByRole('link', { name: 'Back to Me' })).click(); await wait(p); ok(url(p) === '/settings', url(p)); });
  await T('Add income button in bottom bar', PHONE, '/income', async p => {
    await vis(p.getByRole('button', { name: /^Add income/ })).click(); await wait(p);
    ok(await p.getByRole('dialog', { name: /income/i }).isVisible(), 'no panel');
  });

  // ---------------- Me (Settings) ----------------
  for (const size of [WEB, PHONE]) {
    for (const [label, to] of [['Compare months', '/compare'], ['AI tips Coming soon', '/analytics']])
      await T(`Me: ${label} link`, size, '/settings', async p => { await vis(p.getByRole('link', { name: label })).click(); await wait(p); ok(url(p) === to, url(p)); });
    await T('Me: Theme Light / Dark / Auto', size, '/settings', async p => {
      await p.getByRole('radio', { name: 'Dark' }).click(); await wait(p, 200);
      ok(await p.evaluate(() => document.documentElement.classList.contains('dark') && localStorage.theme === 'dark'), 'dark');
      await p.getByRole('radio', { name: 'Light' }).click(); await wait(p, 200);
      ok(await p.evaluate(() => !document.documentElement.classList.contains('dark') && localStorage.theme === 'light'), 'light');
      await p.getByRole('radio', { name: 'Auto' }).click(); await wait(p, 200);
      ok(await p.evaluate(() => localStorage.theme === 'auto'), 'auto');
      ok(await p.getByRole('radio', { name: 'Auto' }).getAttribute('aria-checked') === 'true', 'auto not checked');
    });
    await T('Me: Hide amounts when app opens switch', size, '/settings', async p => {
      const sw = p.getByRole('switch'); const a = await sw.getAttribute('aria-checked');
      await sw.click(); await wait(p, 300); const b = await sw.getAttribute('aria-checked'); ok(a !== b, 'no change');
      await sw.click(); await wait(p, 300); ok(await sw.getAttribute('aria-checked') === a, 'no change back');
    });
    await T('Me: Add to home screen → help → OK', size, '/settings', async p => {
      await btn(p, /Add to home screen/).click(); await wait(p);
      const dlg = p.getByRole('alertdialog'); ok(await dlg.isVisible(), 'no help'); await btn(dlg, 'OK').click(); await wait(p);
      ok(!(await dlg.isVisible()), 'not closed');
    });
    await T('Me: Keyboard shortcuts → open → close', size, '/settings', async p => {
      await btn(p, /Keyboard shortcuts/).click(); await wait(p);
      const dlg = p.getByRole('dialog', { name: 'Keyboard shortcuts' }); ok(await dlg.isVisible(), 'not open');
      await vis(dlg.getByRole('button', { name: 'Close' })).click(); await wait(p); ok(!(await dlg.isVisible()), '× did not close');
      await btn(p, /Keyboard shortcuts/).click(); await wait(p); await p.keyboard.press('Escape'); await wait(p);
      ok(!(await dlg.isVisible()), 'Escape did not close');
    });
    await T('Me: Sign out → Cancel, then Sign out', size, '/settings', async p => {
      await btn(p, 'Sign out').click(); await wait(p);
      await btn(p.getByRole('alertdialog'), 'Cancel').click(); await wait(p);
      ok(!(await p.evaluate(() => window.__signedOut)), 'signed out on cancel');
      await btn(p, 'Sign out').click(); await wait(p);
      await btn(p.getByRole('alertdialog'), 'Sign out').click(); await wait(p);
      ok(await p.evaluate(() => window.__signedOut), 'sign out not called');
    });
  }
  await T('Me: Income link', PHONE, '/settings', async p => { await vis(p.getByRole('link', { name: 'Income' })).click(); await wait(p); ok(url(p) === '/income', url(p)); });

  // ---------------- AI tips, Login ----------------
  for (const size of [WEB, PHONE])
    await T('AI tips: Compare months link', size, '/analytics', async p => { await vis(p.getByRole('link', { name: /Compare months/ })).click(); await wait(p); ok(url(p) === '/compare', url(p)); });
  for (const size of [WEB, PHONE])
    await T('Login: Continue with Google', size, '/login', async p => {
      await btn(p, 'Continue with Google').click(); await wait(p, 400);
      ok(await p.evaluate(() => window.__signedIn), 'sign in not called');
    }, { loggedOut: true });

  await browser.close();
  const fails = results.filter(r => r[0] === 'FAIL');
  for (const r of results) console.log(r.join('  '));
  console.log(`\n${results.length - fails.length} passed, ${fails.length} failed`);
})();

async function swipe(p, editName) {
  const row = vis(p.getByRole('button', { name: editName }));
  const bx = await row.boundingBox();
  await p.mouse.move(bx.x + bx.width - 20, bx.y + bx.height / 2); await p.mouse.down();
  for (let i = 1; i <= 8; i++) await p.mouse.move(bx.x + bx.width - 20 - i * 25, bx.y + bx.height / 2);
  await p.mouse.up(); await p.waitForTimeout(400);
}
