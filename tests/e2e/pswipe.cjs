const { chromium } = require('playwright');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  const cdp = await ctx.newCDPSession(p);
  const swipe = async (loc, dx, dy = 0) => {
    const bx = await loc.boundingBox();
    const x0 = bx.x + bx.width / 2, y0 = bx.y + bx.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 8; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (dx * i) / 8, y: y0 + (dy * i) / 8 }] });
      await p.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(600);
  };
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(1300);
  await p.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().tap(); await p.waitForTimeout(700);
  const dateBtn = () => p.getByRole('button', { name: 'Pick a date' });
  const label = async () => (await dateBtn().innerText()).trim();
  const row = () => dateBtn().locator('xpath=..');
  const listHead = async () => { const t = await p.locator('ul[aria-label^="Expenses on"]').getAttribute('aria-label').catch(() => null); return t; };
  const d0 = await p.getByRole('dialog').count();
  ok(/22 Dec/.test(await label()), 'start 22 Dec: ' + await label());
  await swipe(row(), 120); // right = day before
  ok(/21 Dec/.test(await label()), 'swipe right → 21 Dec: ' + await label());
  ok((await listHead()) === null || /21 Dec/.test(await listHead()), 'list follows: ' + await listHead());
  ok((await p.getByRole('dialog').count()) === d0, 'no date picker opened by the swipe');
  await swipe(row(), -120); await swipe(row(), -120); // left = next day ×2
  ok(/23 Dec/.test(await label()), 'two left swipes → 23 Dec: ' + await label());
  await swipe(row(), 20); // too short: no change
  ok(/23 Dec/.test(await label()), 'short swipe does nothing: ' + await label());
  await swipe(row(), 10, 120); // mostly vertical: no change
  ok(/23 Dec/.test(await label()), 'vertical drag does nothing: ' + await label());
  await dateBtn().tap(); await p.waitForTimeout(500);
  ok((await p.getByRole('dialog').count()) > d0, 'tap still opens the date picker');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  // arrows still work
  await p.getByRole('button', { name: 'Day before' }).tap(); await p.waitForTimeout(300);
  ok(/22 Dec/.test(await label()), 'arrow still works: ' + await label());
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= 390, 'no sideways scroll ' + sw);
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
