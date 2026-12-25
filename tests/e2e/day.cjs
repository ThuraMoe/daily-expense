const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
const D = SHOTS;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [label, opts] of [['pc', { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 }], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) for (const dark of [false, true]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(d => localStorage.setItem('theme', d ? 'dark' : 'light'), dark);
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    const tag = label + (dark ? ' dark' : '');
    // count of expenses per date from History, for comparison
    const histCount = async (d) => {
      await p.goto(`http://localhost:5199/history?mode=day&date=${d}`); await p.waitForTimeout(1200);
      const t = await p.locator('main').innerText(); const m = t.match(/(\d+) items?/); return m ? Number(m[1]) : 0;
    };
    const days = ['2026-12-21', '2026-12-20', '2026-12-19'];
    const want = {}; for (const d of days) want[d] = await histCount(d);
    // open Add expense on Home for today
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1200);
    await p.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(700);
    const list = () => p.locator('ul[aria-label^="Expenses on"]');
    const count = async () => (await list().count()) ? await list().locator('li').count() : 0;
    const today0 = await count();
    // go back one day at a time and compare with History
    for (const d of days) {
      await p.getByRole('button', { name: 'Day before' }).click(); await p.waitForTimeout(600);
      const c = await count();
      ok(c === want[d], `${tag} ${d}: panel ${c} vs history ${want[d]}`);
      if (c) {
        ok(await list().getByRole('button', { name: /^Remove / }).count() === 0, `${tag} ${d}: no × on saved items`);
        const done = await p.getByRole('button', { name: /^Done/ }).innerText();
        ok(/see all of/.test(done), `${tag} ${d}: Done label ${done}`);
      }
    }
    if (!dark) await p.getByRole('dialog').or(p.locator('div.fixed.z-50')).first().screenshot({ path: D + `day-${label}.png` }).catch(async () => await p.screenshot({ path: D + `day-${label}.png` }));
    // add one on this date: shows Just added at top with ×, count +1
    const before = await count();
    await p.getByLabel('Amount', { exact: true }).fill('3.25'); await p.getByLabel('Amount', { exact: true }).press('Enter'); await p.waitForTimeout(800);
    const after = await count();
    ok(after === before + 1, `${tag} add: ${before} → ${after}`);
    const first = list().locator('li').first();
    ok(/Just added/.test(await first.innerText()) && /3\.25/.test(await first.innerText()), `${tag} newest first, Just added`);
    ok(await list().getByRole('button', { name: /^Remove / }).count() === 1, `${tag} × only on the added one`);
    // remove it
    await list().getByRole('button', { name: /^Remove / }).click(); await p.waitForTimeout(800);
    ok(await count() === before, `${tag} remove → ${await count()} (want ${before})`);
    // date picker jump
    await p.getByRole('button', { name: 'Day after' }).click(); await p.waitForTimeout(600);
    ok(await count() === want['2026-12-20'], `${tag} day after works`);
    // amounts visible even while hidden
    // Done opens History of that date
    await p.getByRole('button', { name: /^Done/ }).click(); await p.waitForTimeout(800);
    ok(p.url().includes('mode=day&date=2026-12-20'), `${tag} Done → ${p.url()}`);
    // edit mode: no list
    await p.getByRole('button', { name: /^Edit / }).filter({ visible: true }).first().click(); await p.waitForTimeout(700);
    ok(await list().count() === 0, `${tag} edit mode has no list`);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= opts.viewport.width, `${tag} no sideways scroll ${sw}`);
    await ctx.close();
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
