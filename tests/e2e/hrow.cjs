const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const cases = [['mouse 786', { viewport: { width: 786, height: 1000 } }, true], ['mouse 768', { viewport: { width: 768, height: 1000 } }, true], ['mouse 900 dark', { viewport: { width: 900, height: 1000 }, colorScheme: 'dark' }, true], ['mouse 1440', { viewport: { width: 1440, height: 1000 } }, true], ['tablet touch 820', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }, false], ['phone 390', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, false], ['mouse 600', { viewport: { width: 600, height: 900 } }, false]];
  for (const [label, opts, buttons] of cases) {
    const ctx = await b.newContext({ ...opts, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    await p.goto('http://localhost:5199/history?mode=month&month=2026-12'); await p.waitForTimeout(1500);
    const edits = await p.locator('div.h-16').filter({ has: p.locator('button[aria-label^="Delete "]') }).filter({ visible: true }).count();
    const hint = await p.getByText('Swipe a row left to delete it or not count it.').isVisible().catch(() => false);
    ok(buttons ? edits > 0 && !hint : edits === 0 && hint, `${label}: buttons ${edits}, hint ${hint}`);
    if (buttons) {
      // nothing overflows the row; name keeps some room
      const r = await p.evaluate(() => { const btn = [...document.querySelectorAll('button[aria-label^="Delete "]')].find(x => x.offsetParent); const row = btn.parentElement.parentElement.closest('div'); const rr = btn.closest('div.h-16').getBoundingClientRect(); const br = btn.getBoundingClientRect(); const name = btn.closest('div.h-16').querySelector('.truncate.text-\\[17px\\]'); return { inside: br.right <= rr.right + 1, nameW: Math.round(name.getBoundingClientRect().width) }; });
      ok(r.inside && r.nameW >= 90, `${label}: fits ${JSON.stringify(r)}`);
      // buttons work
      await p.getByRole('button', { name: /^Edit / }).filter({ visible: true }).first().click(); await p.waitForTimeout(500);
      ok(await p.getByRole('dialog', { name: 'Edit expense' }).count() === 1, `${label}: Edit opens`);
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    }
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= opts.viewport.width, `${label}: no sideways scroll ${sw}`);
    if (label === 'mouse 786' || label === 'mouse 900 dark') await p.locator('main').screenshot({ path: `${SHOTS}hrow-${label.split(' ')[1]}.png` });
    if (label === 'mouse 786') { await p.goto('http://localhost:5199/history?mode=year&year=2026'); await p.waitForTimeout(1500); ok(/Dec 2026|\d+ Dec/.test(await p.locator('div.h-16').filter({ visible: true }).first().innerText()), 'year shows date under name'); }
    await ctx.close();
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
