const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
const D = SHOTS;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [label, opts] of [['pc', { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 }], ['phone', { viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    // Old-style limits (one value for every month), saved before months existed.
    await p.addInitScript(() => {
      let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v; db.expenses.users.test.preferences.limits = { show: true, usd: { day: 20, month: 600 } }; } });
    });
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    const tag = label;
    const nav = async (u) => { await p.evaluate((x) => { history.pushState({}, '', x); dispatchEvent(new PopStateEvent('popstate')); }, u); await p.waitForTimeout(900); };
    const homeMonth = async (m) => { await nav('/history'); await nav(`/?month=${m}`); };
    const limitCard = () => p.locator('[aria-hidden="false"]').filter({ hasText: 'Spent' }).filter({ visible: true }).first();
    const monthBar = async () => { const t = await limitCard().innerText(); const m = t.match(/Monthly limit (\$[\d,.]+)/); return m ? m[1] : null; };
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1500);
    // migration
    const prefs = await p.evaluate(() => JSON.parse(JSON.stringify(window.__DB.expenses.users.test.preferences.limits)));
    ok(!prefs.usd && prefs.months?.['2026-12']?.usd?.month?.v === 600 && prefs.months['2026-12'].usd.day.v === 20, tag + ' old limits moved to Dec 2026: ' + JSON.stringify(prefs));
    ok((await monthBar()) === '$600.00', tag + ' Dec shows $600: ' + await monthBar());
    await homeMonth('2026-11'); ok((await monthBar()) === null, tag + ' Nov has no limit');
    await homeMonth('2027-01'); ok((await monthBar()) === '$600.00', tag + ' Jan carries $600: ' + await monthBar());
    // sheet from Home "Change" opens on the month shown
    await limitCard().getByRole('button', { name: /Change spending limits/ }).click(); await p.waitForTimeout(400);
    const dlg = p.getByRole('dialog', { name: 'Spending limits' });
    ok(/January 2027/.test(await dlg.innerText()), tag + ' Change opens on January 2027');
    const box = (kind, c, m) => p.getByLabel(`${kind === 'day' ? 'Daily' : 'Monthly'} limit in ${c} for ${m}`);
    ok((await box('month', '$', 'January 2027').inputValue()) === '' && /^\$600$/.test(await box('month', '$', 'January 2027').getAttribute('placeholder')) && /carry on from Dec 2026/.test(await dlg.innerText()), tag + ' Jan box empty, shows "600 · from Dec": ' + await box('month', '$', 'January 2027').getAttribute('placeholder'));
    // set March 2027 = 800 (future: carries on)
    await p.getByRole('button', { name: 'Month after' }).click(); await p.getByRole('button', { name: 'Month after' }).click(); await p.waitForTimeout(200);
    await box('month', '$', 'March 2027').fill('800');
    await p.getByRole('button', { name: 'Month after' }).click(); await p.waitForTimeout(200);
    ok(/^\$800$/.test(await box('month', '$', 'April 2027').getAttribute('placeholder')) && /carry on from Dec 2026 and Mar 2027/.test(await dlg.innerText()), tag + ' Apr follows Mar 800');
    await p.getByRole('button', { name: 'Month before' }).click(); await p.getByRole('button', { name: 'Month before' }).click(); await p.waitForTimeout(200);
    ok(/^\$600$/.test(await box('month', '$', 'February 2027').getAttribute('placeholder')), tag + ' Feb still follows Dec 600');
    // Feb = 0 → no limit in Feb only (Mar has its own)
    await box('month', '$', 'February 2027').fill('0');
    // back to a finished month: Oct 2026 = 500 counts for Oct only
    for (let i = 0; i < 4; i++) await p.getByRole('button', { name: 'Month before' }).click();
    await p.waitForTimeout(200);
    ok(/October 2026/.test(await dlg.innerText()) && /has finished/.test(await dlg.innerText()), tag + ' Oct says finished');
    await box('month', '$', 'October 2026').fill('500');
    await p.getByRole('button', { name: 'Month after' }).click(); await p.waitForTimeout(200);
    ok(/No limit/.test(await box('month', '$', 'November 2026').getAttribute('placeholder')), tag + ' Nov not changed by Oct: ' + await box('month', '$', 'November 2026').getAttribute('placeholder'));
    await p.getByRole('button', { name: 'Month after' }).click(); await p.waitForTimeout(200);
    ok((await box('month', '$', 'December 2026').inputValue()) === '600', tag + ' Dec keeps own 600');
    if (label === 'pc') await dlg.screenshot({ path: D + 'pm-sheet-dec.png' });
    await p.getByRole('button', { name: 'Month after' }).click(); await p.waitForTimeout(200);
    if (label === 'pc') await dlg.screenshot({ path: D + 'pm-sheet-jan.png' });
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    // Home per month
    const want = { '2026-10': '$500.00', '2026-11': null, '2026-12': '$600.00', '2027-01': '$600.00', '2027-02': null, '2027-03': '$800.00', '2027-04': '$800.00' };
    for (const [m, w] of Object.entries(want)) { await homeMonth(m); const got = await monthBar(); ok(got === w, `${tag} Home ${m}: ${got} (want ${w})`); }
    // History month view
    await nav('/history?mode=month&month=2027-03');
    ok(/Monthly limit \$800/.test(await p.locator('main').innerText()), tag + ' History Mar 2027 vs $800');
    await nav('/history?mode=day&date=2026-11-15');
    ok(await p.locator('main [role="meter"]').count() === 0, tag + ' History day in Nov: no daily limit');
    await nav('/history?mode=day&date=2026-12-15');
    ok(/Daily limit \$20/.test(await p.locator('main').innerText()), tag + ' History day in Dec: daily limit');
    // Me row: this month summary
    await nav('/settings');
    ok(/\$20.*a day.*\$600.*a month/s.test(await p.getByRole('button', { name: /Spending limits/ }).innerText()), tag + ' Me row shows Dec limits');
    // clear Dec's own → follows Nov (none: Oct was only for Oct)
    await p.getByRole('button', { name: /Spending limits/ }).click(); await p.waitForTimeout(300);
    await box('month', '$', 'December 2026').fill(''); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await homeMonth('2026-12');
    ok((await monthBar()) === null && /of \$20\.00/.test(await p.locator('main').innerText()), tag + ' Dec cleared: monthly bar gone (daily stays)');
    await homeMonth('2027-01'); ok((await monthBar()) === null, tag + ' Jan no longer carries 600');
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= opts.viewport.width, tag + ' no sideways scroll ' + sw);
    await ctx.close();
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
