const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const D = SHOTS;
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, scheme] of [[390, 'light'], [360, 'dark']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: true, isMobile: true, colorScheme: scheme, deviceScaleFactor: w === 390 ? 2 : 1 });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    const cdp = await ctx.newCDPSession(p);
    const swipe = async (loc, dx) => {
      const bx = await loc.boundingBox(); const x0 = bx.x + bx.width / 2, y0 = bx.y + bx.height / 2;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (dx * i) / 8, y: y0 }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500);
    };
    const tx = (loc) => loc.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m41);
    // ── History
    await p.goto('http://localhost:5199/history');
    if (!p.url().includes('history')) await p.goto('http://localhost:5199/history');
    await p.waitForTimeout(900);
    const hint = p.getByText('Swipe a row left to delete it or not count it.');
    ok(await hint.isVisible(), w + ' hint shown');
    const rows = p.getByRole('button', { name: /^Edit / }).filter({ visible: true });
    await p.waitForTimeout(900); // into the peek
    const t1 = await tx(rows.first());
    ok(t1 < -100, w + ' first row peeks open: ' + t1);
    ok(Math.abs(await tx(rows.nth(1))) < 1, w + ' second row stays');
    if (w === 390) await p.screenshot({ path: D + 'hint-peek.png' });
    await p.waitForTimeout(1600);
    ok(Math.abs(await tx(rows.first())) < 1, w + ' peek closes again');
    // Navigate away and back (same visit, not swiped yet) → hint still there, peeks again.
    await p.getByRole('link', { name: 'Home' }).filter({ visible: true }).first().click(); await p.waitForTimeout(500);
    await p.getByRole('link', { name: 'History' }).filter({ visible: true }).first().click(); await p.waitForTimeout(1300);
    ok(await tx(rows.first()) < -50, w + ' peeks again on next visit');
    // A tap during the peek opens the editor (not just closes the row).
    await rows.first().tap(); await p.waitForTimeout(500);
    ok(await p.getByRole('dialog', { name: 'Edit expense' }).count() === 1, w + ' tap during peek edits');
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    // User swipes a row → hint gone, remembered.
    await swipe(rows.nth(1), -200);
    ok(await p.getByRole('button', { name: /^Delete / }).filter({ visible: true }).count() >= 1, w + ' swipe opens buttons');
    ok(!(await hint.isVisible()), w + ' hint gone after swipe');
    ok(await p.evaluate(() => localStorage.getItem('swipeHintSeen')) === '1', w + ' remembered');
    await p.reload(); await p.waitForTimeout(2200);
    ok(await hint.count() === 0, w + ' no hint after reload');
    ok(Math.abs(await tx(rows.first())) < 1, w + ' no peek after reload');
    ok(await p.getByText('Tap a row to edit').count() === 0, w + ' old bottom hint gone');
    // ── Add expense categories
    await p.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(700);
    const d = p.getByRole('dialog', { name: 'Add expense' });
    ok(await d.getByText(/^Category · 19$/).isVisible(), w + ' count heading');
    const more = d.getByRole('button', { name: 'More categories' }), prev = d.getByRole('button', { name: 'Previous categories' });
    ok(await more.isVisible(), w + ' › shown'); ok(await prev.count() === 0, w + ' no ‹ at start');
    if (w === 390) await p.screenshot({ path: D + 'hint-cats.png' });
    await more.click(); await p.waitForTimeout(600);
    ok(await prev.isVisible(), w + ' ‹ after scrolling');
    for (let i = 0; i < 6 && await more.count(); i++) { await more.click(); await p.waitForTimeout(500); }
    ok(await more.count() === 0, w + ' › gone at the end');
    const last = d.getByRole('radio', { name: /Others/ });
    ok(await last.isVisible(), w + ' last chip reachable');
    if (w === 390) await p.screenshot({ path: D + 'hint-cats-end.png' });
    // Arrows add no Tab stop: Tab from Amount still goes to Name.
    await d.getByLabel('Amount', { exact: true }).focus(); await p.keyboard.press('Tab');
    ok(await p.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.getAttribute('placeholder')) !== 'More categories', w + ' arrows not in Tab order');
    await prev.click(); await p.waitForTimeout(500);
    await ctx.close();
  }
  // PC: no hint, no arrows, no heading.
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } }); const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199/history'); await p.waitForTimeout(1200);
  ok(!(await p.getByText('Swipe a row left').isVisible()), 'pc no swipe hint');
  await p.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(700);
  ok(!(await p.getByRole('button', { name: 'More categories' }).isVisible()), 'pc no arrow');
  ok(!(await p.getByText(/^Category · 19$/).isVisible()), 'pc no heading');
  await b.close();
  console.log(errs.length ? 'errors: ' + errs.join(' | ') : 'no errors'); console.log(pass + ' passed, ' + fail + ' failed');
})();
