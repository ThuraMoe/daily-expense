// Themes & Color (TASK-034): seasonal dates and overlaps, picking a theme, saving to the
// browser and Firebase, reload without a flash of the wrong theme, Animations off and
// reduced motion, "Coming soon" themes and colors that cannot be picked, the
// Color · Blue look staying as it was, and the Forest theme (glass style).
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:5199';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const NOW = '2026-12-22T10:00:00';

// Starts with nothing saved about the look (a new user or a new device): no
// appearance in the fake Firebase and none in the browser.
const freshUser = () => {
  window.__freshDevice = true;
  let db;
  Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v; delete db.expenses.users.test.preferences.appearance; } });
};
// The fake data resets on every page load; this keeps the saved look across reloads
// (as real Firebase would) by putting the browser's copy back into the fake Firebase.
const persist = () => {
  let db;
  Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => {
    db = v; const a = localStorage.getItem('appearance'); if (a) db.expenses.users.test.preferences.appearance = JSON.parse(a);
  } });
};
// Notes the theme on <html> when <body> first appears, before the app's code runs.
const watchFirstPaint = () => {
  new MutationObserver((_, o) => {
    if (document.body) { window.__themeAtBody = document.documentElement.dataset.theme || 'none'; o.disconnect(); }
  }).observe(document, { childList: true, subtree: true });
};
const html = (p, k) => p.evaluate((k) => document.documentElement.dataset[k], k);
const saved = (p) => p.evaluate(() => ({ fb: window.__DB.expenses.users.test.preferences.appearance, ls: JSON.parse(localStorage.getItem('appearance') || 'null') }));
// Status bar colors as "light-media-color,dark-media-color".
const meta = (p) => p.evaluate(() => {
  const all = [...document.querySelectorAll('meta[name="theme-color"]')];
  const pick = (d) => all.find((m) => (m.media || '').includes(d))?.content;
  return pick('light') + ',' + pick('dark');
});
const css = (p, sel, prop) => p.locator(sel).filter({ visible: true }).first().evaluate((e, prop) => getComputedStyle(e)[prop], prop);

(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (path, { init = [], scheme = 'light', w = 390, h = 844, now = NOW, motion = 'no-preference' } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 768, isMobile: w < 768, colorScheme: scheme, reducedMotion: motion });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    for (const s of init) await (Array.isArray(s) ? p.addInitScript(s[0], s[1]) : p.addInitScript(s));
    await p.clock.setFixedTime(new Date(now));
    await p.goto(BASE + path); await p.waitForTimeout(1500);
    return { c, p };
  };

  // 1. The seasonal rule (pure functions in src/theme/appearance.ts).
  {
    const { c, p } = await open('/');
    const r = await p.evaluate(async () => {
      const m = await import('/src/theme/appearance.ts');
      const days = ['2026-12-14', '2026-12-15', '2026-12-22', '2026-12-28', '2026-12-29', '2027-01-04', '2027-01-05',
        '2027-02-03', '2027-02-04', '2027-02-17', '2027-02-18', '2027-04-02', '2027-04-03', '2027-04-20', '2027-04-21'];
      const on = Object.fromEntries(days.map((d) => [d, m.festivalOn(d)]));
      // Two made-up festivals 6 days apart: on the day in the middle both are 3 days away.
      const fake = [{ id: 'valentine', days: () => ['01-10', '01-10'] }, { id: 'thingyan', days: () => ['01-16', '01-16'] }];
      const tie = { d12: m.festivalOn('2027-01-12', fake), d13: m.festivalOn('2027-01-13', fake), d14: m.festivalOn('2027-01-14', fake) };
      const A = (o) => ({ ...m.DEFAULT_APPEARANCE, ...o });
      const act = {
        def: m.activeTheme(m.DEFAULT_APPEARANCE, '2026-12-22'),
        off: m.activeTheme(A({ seasonal: false }), '2026-12-22'),
        ny: m.activeTheme(A({}), '2026-12-29'),
        july: m.activeTheme(A({}), '2026-07-01'),
        byHand: m.activeTheme(A({ theme: 'christmas', seasonal: false }), '2026-07-01'),
      };
      const span = m.activeSpan(A({}), '2026-12-22');
      const parsed = [m.parseAppearance({ theme: 'valentine', color: 'violet' }), m.parseAppearance('junk'), m.parseAppearance({ theme: 'christmas', seasonal: false, animations: false }), m.parseAppearance({ theme: 'forest' })];
      return { on, tie, act, span, parsed, def: m.DEFAULT_APPEARANCE };
    });
    const want = { '2026-12-14': null, '2026-12-15': 'christmas', '2026-12-22': 'christmas', '2026-12-28': 'christmas', '2026-12-29': 'newyear',
      '2027-01-04': 'newyear', '2027-01-05': null, '2027-02-03': null, '2027-02-04': 'valentine', '2027-02-17': 'valentine', '2027-02-18': null,
      '2027-04-02': null, '2027-04-03': 'thingyan', '2027-04-20': 'thingyan', '2027-04-21': null };
    for (const [d, t] of Object.entries(want)) ok(r.on[d] === t, `festival on ${d}: ${r.on[d]} (want ${t})`);
    ok(r.tie.d12 === 'valentine' && r.tie.d14 === 'thingyan', `closer festival day wins: ${JSON.stringify(r.tie)}`);
    ok(r.tie.d13 === 'thingyan', `tie goes to the upcoming festival: ${r.tie.d13}`);
    ok(r.def.theme === 'color' && r.def.color === 'blue' && r.def.seasonal === true && r.def.animations === true, 'default is Color · Blue, seasonal and animations on');
    ok(r.act.def === 'christmas', 'seasonal on: Christmas on 22 Dec');
    ok(r.act.off === 'color', 'seasonal off: own theme on 22 Dec');
    ok(r.act.ny === 'newyear', 'New Year is built: seasonal New Year on 29 Dec');
    ok(r.act.july === 'color', 'ordinary day: own theme');
    ok(r.act.byHand === 'christmas', 'Christmas picked by hand shows any day');
    ok(r.span.theme === 'christmas' && r.span.from === '2026-12-15' && r.span.to === '2026-12-28', `Christmas span ${JSON.stringify(r.span)}`);
    ok(r.parsed[0].theme === 'color' && r.parsed[0].color === 'blue', 'saved themes / colors not built yet fall back to Color · Blue');
    ok(r.parsed[1].theme === 'color' && r.parsed[1].seasonal === true, 'bad saved value gives the default');
    ok(r.parsed[2].theme === 'christmas' && r.parsed[2].seasonal === false && r.parsed[2].animations === false, 'saved choices are kept');
    ok(r.parsed[3].theme === 'forest', 'Forest is built: a saved Forest is kept');
    await c.close();
  }

  // 2. Color · Blue (the seeded user: Color · Blue, seasonal off) looks as before.
  for (const scheme of ['light', 'dark']) {
    const { c, p } = await open('/', { scheme });
    ok(await html(p, 'theme') === 'color' && await html(p, 'color') === 'blue', `${scheme} Blue: data-theme color, data-color blue`);
    const blue = scheme === 'dark' ? 'rgb(77, 91, 255)' : 'rgb(27, 43, 255)';
    ok(await css(p, 'button:has-text("Add expense")', 'backgroundColor') === blue, `${scheme} Blue: Add expense button ${blue}`);
    ok(await p.locator('[data-deco], [data-xm-behind]').count() === 0, `${scheme} Blue: no decoration`);
    ok(await p.locator('[data-period-button]').first().evaluate((e) => getComputedStyle(e).boxShadow) === 'none', `${scheme} Blue: month button not changed`);
    ok(await meta(p) === '#f3f3f5,#12121a', `${scheme} Blue: status bar color ${await meta(p)}`);
    await c.close();
  }

  // 3. A new user on 22 Dec: seasonal on by default, so Christmas shows by itself; nothing saved yet.
  {
    const { c, p } = await open('/', { init: [freshUser] });
    ok(await html(p, 'theme') === 'christmas', 'new user on 22 Dec: Christmas (seasonal on)');
    const s = await saved(p);
    ok(!s.fb && !s.ls, 'new user: nothing saved until a choice is made');
    ok(await p.locator('[data-xm-behind]').count() > 0, 'Christmas: top scene drawn');
    ok(await p.locator('[data-deco]').evaluateAll((els) => els.every((e) => getComputedStyle(e).pointerEvents === 'none' || e.closest('[aria-hidden="true"]'))), 'decoration is not clickable');
    await c.close();
  }
  // ... and on an ordinary day: Color · Blue.
  {
    const { c, p } = await open('/', { init: [freshUser], now: '2026-07-10T10:00:00' });
    ok(await html(p, 'theme') === 'color', 'new user in July: Color · Blue');
    await c.close();
  }

  // 4. Me → Themes & Color: pick Christmas by hand, saved, reload without a flash.
  {
    const { c, p } = await open('/settings', { init: [persist, watchFirstPaint] });
    const row = p.getByRole('link', { name: /Themes & Color/ });
    ok(await row.count() === 1 && /Color/.test(await row.innerText()), 'Me: Themes & Color row shows the theme');
    await row.click(); await p.waitForTimeout(800);
    ok(new URL(p.url()).pathname === '/settings/themes', 'row opens /settings/themes');
    const tile = (n) => p.getByRole('radio', { name: new RegExp('^' + n) });
    ok(await tile('Color').getAttribute('aria-checked') === 'true', 'Color tile checked');
    // Coming soon themes cannot be picked.
    for (const n of ['Valentine', 'Thingyan']) {
      ok(await tile(n).getAttribute('aria-disabled') === 'true' && /coming soon/i.test(await tile(n).getAttribute('aria-label')), `${n}: coming soon`);
    }
    ok(await tile('Forest').getAttribute('aria-disabled') === 'false', 'Forest: can be picked');
    await tile('Valentine').click({ force: true }); await p.waitForTimeout(300);
    ok(await html(p, 'theme') === 'color' && (await saved(p)).fb.theme === 'color', 'tapping Valentine changes nothing');
    await tile('Christmas').click(); await p.waitForTimeout(500);
    ok(await html(p, 'theme') === 'christmas', 'picked Christmas: shown');
    ok(await tile('Christmas').getAttribute('aria-checked') === 'true', 'Christmas tile checked');
    const s = await saved(p);
    ok(s.fb && s.fb.theme === 'christmas' && s.fb.color === 'blue' && s.fb.seasonal === false && s.fb.animations === true, `saved to Firebase preferences/appearance ${JSON.stringify(s.fb)}`);
    ok(s.ls && s.ls.theme === 'christmas', 'saved in the browser');
    ok(await meta(p) === '#f6efe2,#24100f', `Christmas status bar colors ${await meta(p)}`);
    ok(await css(p, 'h1', 'color') === 'rgb(58, 15, 23)', 'Christmas title color');
    await p.reload(); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__themeAtBody) === 'christmas', `reload: Christmas before the app loads (${await p.evaluate(() => window.__themeAtBody)})`);
    await p.waitForTimeout(1200);
    ok(await html(p, 'theme') === 'christmas', 'reload: still Christmas');

    // Color tab: info card, Violet / Plum not selectable, "Use Color theme" goes back.
    await p.getByRole('tab', { name: 'Color' }).click(); await p.waitForTimeout(400);
    ok(/tab=color/.test(p.url()), 'Color tab kept in the URL');
    ok(await p.getByText('Christmas is on now').count() === 1, 'Color tab: "Christmas is on now"');
    for (const n of ['Violet', 'Plum']) {
      const r = p.getByRole('radio', { name: new RegExp('^' + n) });
      ok(await r.getAttribute('aria-disabled') === 'true', `${n}: coming soon`);
      await r.click({ force: true }); await p.waitForTimeout(200);
    }
    ok((await saved(p)).fb.color === 'blue', 'tapping Violet / Plum changes nothing');
    await p.getByRole('button', { name: 'Use Color theme' }).click(); await p.waitForTimeout(400);
    ok(await html(p, 'theme') === 'color' && (await saved(p)).fb.theme === 'color', 'Use Color theme: back to Color · Blue');
    await p.reload(); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__themeAtBody) === 'color', 'reload: Color before the app loads');
    await c.close();
  }

  // 5. Seasonal switch: on → Christmas by itself on 22 Dec, off → own theme.
  {
    const { c, p } = await open('/settings/themes', { init: [persist] });
    const sw = p.getByRole('switch', { name: 'Seasonal themes' });
    ok(await sw.getAttribute('aria-checked') === 'false', 'seeded user: seasonal off');
    await sw.click(); await p.waitForTimeout(400);
    ok(await html(p, 'theme') === 'christmas', 'seasonal on: Christmas on 22 Dec');
    ok((await saved(p)).fb.seasonal === true && (await saved(p)).fb.theme === 'color', 'seasonal saved, own theme kept');
    ok(await p.getByRole('radio', { name: /^Christmas/ }).getAttribute('aria-checked') === 'true', 'Christmas tile shows "Now"');
    await p.reload(); await p.waitForTimeout(1500);
    ok(await html(p, 'theme') === 'christmas', 'reload: seasonal Christmas stays');
    await p.getByRole('switch', { name: 'Seasonal themes' }).click(); await p.waitForTimeout(400);
    ok(await html(p, 'theme') === 'color', 'seasonal off: Color · Blue');
    await c.close();
  }
  // Seasonal on in July: nothing changes.
  {
    const on = () => localStorage.setItem('appearance', JSON.stringify({ theme: 'color', color: 'blue', seasonal: true, animations: true }));
    const { c, p } = await open('/', { init: [on, freshUser], now: '2026-07-10T10:00:00' });
    ok(await html(p, 'theme') === 'color', 'seasonal on in July: Color · Blue');
    await c.close();
  }

  // 6. Animations: falling snow only with the switch on and no reduced motion; static decoration stays.
  // Christmas picked by hand, saved in the browser and Firebase (pass [fn, animations]).
  const xmasInit = (anim) => {
    const a = { theme: 'christmas', color: 'blue', seasonal: false, animations: anim };
    localStorage.setItem('appearance', JSON.stringify(a));
    let db;
    Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v; db.expenses.users.test.preferences.appearance = a; } });
  };
  const xmas = (anim) => [xmasInit, anim];
  {
    const { c, p } = await open('/settings', { init: [xmas(true)] });
    ok(await html(p, 'motion') === 'on', 'animations on: data-motion on');
    ok(await p.locator('[data-xm-falling]').count() > 0, 'animations on: falling snow');
    ok(await p.locator('[data-santa-hat]').count() === 1, 'Santa hat on the Me avatar');
    await p.goto(BASE + '/settings/themes'); await p.waitForTimeout(1200);
    await p.getByRole('switch', { name: 'Animations' }).click(); await p.waitForTimeout(400);
    ok(await html(p, 'motion') === 'off', 'animations off: data-motion off');
    ok(await p.locator('[data-xm-falling]').count() === 0, 'animations off: no falling snow');
    ok(await p.locator('[data-xm-behind]').count() > 0, 'animations off: static decoration stays');
    ok((await saved(p)).fb.animations === false, 'animations saved');
    await c.close();
  }
  {
    const { c, p } = await open('/settings', { init: [xmas(true)], motion: 'reduce' });
    ok(await html(p, 'motion') === 'off', 'reduced motion: data-motion off');
    ok(await p.locator('[data-xm-falling]').count() === 0, 'reduced motion: no falling snow');
    ok(await p.locator('[data-santa-hat]').count() === 1, 'reduced motion: static decoration stays');
    await c.close();
  }

  // 7. Christmas dark and PC: colors and decoration that never covers text or buttons.
  for (const [scheme, w, h] of [['dark', 390, 844], ['light', 1440, 900]]) {
    const { c, p } = await open('/', { init: [xmas(false)], scheme, w, h });
    const tag = `${scheme} ${w}`;
    ok(await html(p, 'theme') === 'christmas', `${tag}: Christmas`);
    if (scheme === 'dark') {
      ok(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--page').trim()) === '#120a0c', 'dark: wine page');
      ok(await css(p, 'button:has-text("Add expense")', 'backgroundColor') === 'rgb(184, 36, 58)', 'dark: Add expense #b8243a');
    } else {
      ok(await css(p, 'button:has-text("Add expense")', 'backgroundColor') === 'rgb(142, 27, 44)', 'light: Add expense #8e1b2c');
    }
    // Every visible button's centre is still the button (decoration never on top).
    const covered = await p.evaluate(() => [...document.querySelectorAll('main button, nav button, nav a')].filter((e) => {
      const r = e.getBoundingClientRect(); if (!r.width || r.top < 0 || r.bottom > innerHeight) return false;
      const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return t && !e.contains(t) && t.closest('[data-deco]');
    }).map((e) => e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20)));
    ok(covered.length === 0, `${tag}: decoration covers ${covered.join(', ')}`);
    await c.close();
  }

  // 8. Forest (glass style): pick it, saved, no flash on reload; photo, glass cards, moss money
  // card, glossy Add expense, floating menu bar, fir branches that never cover text or buttons.
  {
    const { c, p } = await open('/settings/themes', { init: [persist, watchFirstPaint] });
    const tile = (n) => p.getByRole('radio', { name: new RegExp('^' + n) });
    await tile('Forest').click(); await p.waitForTimeout(500);
    ok(await html(p, 'theme') === 'forest', 'picked Forest: shown');
    ok(await tile('Forest').getAttribute('aria-checked') === 'true', 'Forest tile checked');
    const s = await saved(p);
    ok(s.fb && s.fb.theme === 'forest' && s.ls && s.ls.theme === 'forest', `Forest saved ${JSON.stringify(s.fb)}`);
    ok(await meta(p) === '#f6f2e7,#0a130d', `Forest status bar colors ${await meta(p)}`);
    await p.reload(); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__themeAtBody) === 'forest', `reload: Forest before the app loads (${await p.evaluate(() => window.__themeAtBody)})`);
    await c.close();
  }
  const forestInit = () => {
    const a = { theme: 'forest', color: 'blue', seasonal: false, animations: true };
    localStorage.setItem('appearance', JSON.stringify(a));
    let db;
    Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v; db.expenses.users.test.preferences.appearance = a; } });
  };
  for (const [scheme, w, h] of [['light', 390, 844], ['dark', 390, 844], ['light', 1440, 900]]) {
    const { c, p } = await open('/', { init: [forestInit], scheme, w, h });
    const tag = `Forest ${scheme} ${w}`;
    ok(await html(p, 'theme') === 'forest', `${tag}: data-theme forest`);
    ok(await p.evaluate(() => /bg-(light|dark)(-wide)?-?.*\.webp/.test(getComputedStyle(document.body, '::before').backgroundImage)), `${tag}: forest photo behind the page`);
    const glass = await p.locator('main section.bg-card').first().evaluate((e) => getComputedStyle(e).backdropFilter);
    ok(/blur/.test(glass), `${tag}: cards are glass (${glass})`);
    const money = await p.locator('.bg-money').first().evaluate((e) => getComputedStyle(e).backgroundImage);
    ok(/107, 143, 92|77, 110, 69/.test(money), `${tag}: moss money card`);
    if (w < 768) {
      const add = await p.locator('[data-bottom-bar] button:has-text("Add expense")').evaluate((e) => getComputedStyle(e).backgroundImage);
      ok(/54, 128, 90/.test(add), `${tag}: glossy green Add expense`);
      ok(await p.locator('[data-bottom-bar]').evaluate((e) => getComputedStyle(e).backgroundColor) === 'rgba(0, 0, 0, 0)', `${tag}: clear strip behind the menu bar`);
    }
    ok(await p.locator('[data-fir] svg').count() > 0, `${tag}: fir branches drawn`);
    ok(await p.locator('[data-xm-behind], [data-snow-cap]').count() === 0, `${tag}: no Christmas decoration`);
    const covered = await p.evaluate(() => [...document.querySelectorAll('main button, main a, nav button, nav a')].filter((e) => {
      const r = e.getBoundingClientRect(); if (!r.width || r.top < 0 || r.bottom > innerHeight) return false;
      const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return t && !e.contains(t) && t.closest('[data-deco]');
    }).map((e) => e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20)));
    ok(covered.length === 0, `${tag}: decoration covers ${covered.join(', ')}`);
    // No fir branch box overlaps text inside its card.
    const overText = await p.evaluate(() => {
      const bad = [];
      for (const layer of document.querySelectorAll('[data-fir]')) {
        const card = layer.parentElement;
        const sprays = [...layer.children].map((d) => d.querySelector('g').getBoundingClientRect());
        const tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT); let n;
        while ((n = tw.nextNode())) {
          if (!n.textContent.trim() || n.parentElement.closest('[data-deco]')) continue;
          const rg = document.createRange(); rg.selectNodeContents(n);
          for (const q of rg.getClientRects()) for (const g of sprays) {
            const cr = card.getBoundingClientRect();
            const l = Math.max(g.left, cr.left), r = Math.min(g.right, cr.right), t = Math.max(g.top, cr.top), b = Math.min(g.bottom, cr.bottom);
            if (q.width && q.left < r && q.right > l && q.top < b && q.bottom > t) bad.push(n.textContent.trim().slice(0, 20));
          }
        }
      }
      return bad;
    });
    ok(overText.length === 0, `${tag}: fir branch over text: ${overText.join(', ')}`);
    await c.close();
  }
  // History: the swipe actions stay hidden until a row is swiped (rows are clear glass).
  // The first visit peeks the first row on purpose, so mark the hint as seen to check the resting state.
  {
    const { c, p } = await open('/history', { init: [forestInit, () => localStorage.setItem('swipeHintSeen', '1')] });
    const vis = await p.locator('[data-swipe-actions]').first().evaluate((e) => getComputedStyle(e).visibility);
    ok(vis === 'hidden', `Forest History: swipe actions hidden (${vis})`);
    ok(await p.locator('[data-swipe-cover]').first().evaluate((e) => getComputedStyle(e).backgroundColor) === 'rgba(0, 0, 0, 0)', 'Forest History: rows are clear');
    await c.close();
  }

  // 9. New Year: pick it, saved, no flash on reload; purple colours, the owner's painted sky
  // (phone or wide file, light or dark) with the greeting on it, the year from the date, the
  // money card still in the top half, and decoration that never covers buttons or links.
  {
    const { c, p } = await open('/settings/themes', { init: [persist, watchFirstPaint] });
    const tile = (n) => p.getByRole('radio', { name: new RegExp('^' + n) });
    ok(await tile('New Year').getAttribute('aria-disabled') === 'false', 'New Year: can be picked');
    await tile('New Year').click(); await p.waitForTimeout(500);
    ok(await html(p, 'theme') === 'newyear', 'picked New Year: shown');
    const s = await saved(p);
    ok(s.fb && s.fb.theme === 'newyear' && s.ls && s.ls.theme === 'newyear', `New Year saved ${JSON.stringify(s.fb)}`);
    ok(await meta(p) === '#f6ebf6,#151029', `New Year status bar colors ${await meta(p)}`);
    await p.reload(); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__themeAtBody) === 'newyear', `reload: New Year before the app loads (${await p.evaluate(() => window.__themeAtBody)})`);
    await c.close();
  }
  const nyInit = () => {
    const a = { theme: 'newyear', color: 'blue', seasonal: false, animations: true };
    localStorage.setItem('appearance', JSON.stringify(a));
    let db;
    Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v; db.expenses.users.test.preferences.appearance = a; } });
  };
  for (const [scheme, w, h] of [['light', 390, 844], ['dark', 390, 844], ['light', 360, 780], ['light', 1440, 900], ['dark', 1280, 800]]) {
    const { c, p } = await open('/', { init: [nyInit], scheme, w, h });
    const tag = `New Year ${scheme} ${w}`;
    ok(await html(p, 'theme') === 'newyear', `${tag}: data-theme newyear`);
    ok(await p.locator('main [data-ny-behind]').count() === 1, `${tag}: sky at the top`);
    const money = await p.locator('.bg-money').first().evaluate((e) => getComputedStyle(e).backgroundImage);
    ok(/123, 91, 201|90, 58, 160/.test(money) && /svg/.test(money), `${tag}: purple money card with mountains`);
    const year = await p.evaluate(() => { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); });
    ok(new RegExp('Happy\\s*New Year\\s*' + year).test(await p.locator('main').innerText()) || await p.locator(`[aria-label="Happy New Year ${year}"]`).count() > 0, `${tag}: greeting for ${year}`);
    const art = await p.locator('main [data-ny-behind] img').evaluate((e) => ({ src: e.currentSrc, w: e.naturalWidth }));
    ok(art.w >= 1300 && new RegExp(`art-${w < 768 ? 'phone' : 'pc'}-${scheme}`).test(art.src), `${tag}: painted sky ${art.src.split('/').pop()} ${art.w}px`);
    ok(await p.locator('main [data-ny-hero]').count() === 1, `${tag}: greeting on the sky`);
    ok(await p.locator('main [data-ny-petals] .ny-petal').count() >= 10, `${tag}: fallen petals at the foot of the sky`);
    const cardTop = await p.locator('.bg-money').first().evaluate((e) => e.getBoundingClientRect().top);
    ok(cardTop < h * 0.5, `${tag}: money card starts in the top half (${Math.round(cardTop)}px)`);
    ok(await p.locator('[data-xm-behind], [data-snow-cap], [data-fir]').count() === 0, `${tag}: no Christmas or Forest decoration`);
    if (w < 768) {
      const add = await p.locator('[data-bottom-bar] button:has-text("Add expense")').evaluate((e) => getComputedStyle(e).backgroundImage);
      ok(/123, 91, 201|122, 82, 214/.test(add), `${tag}: purple Add expense`);
    }
    const covered = await p.evaluate(() => [...document.querySelectorAll('main button, main a, nav button, nav a')].filter((e) => {
      const r = e.getBoundingClientRect(); if (!r.width || r.top < 0 || r.bottom > innerHeight) return false;
      const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return t && !e.contains(t) && (t.closest('[data-deco]') || t.closest('[data-ny-deco]'));
    }).map((e) => e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20)));
    ok(covered.length === 0, `${tag}: decoration covers ${covered.join(', ')}`);
    await c.close();
  }

  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
