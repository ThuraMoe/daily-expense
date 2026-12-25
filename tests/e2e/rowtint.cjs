const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const D = SHOTS;
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, scheme] of [[390, 'light'], [360, 'dark']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: true, isMobile: true, colorScheme: scheme, deviceScaleFactor: 2 });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    const cdp = await ctx.newCDPSession(p);
    const swipe = async (loc, dx) => {
      const bx = await loc.boundingBox(); const x0 = dx > 0 ? bx.x + bx.width - 30 : bx.x + bx.width / 2, y0 = bx.y + bx.height / 2;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (dx * i) / 8, y: y0 }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500);
    };
    const bg = (loc) => loc.evaluate(el => getComputedStyle(el).backgroundColor);
    const tx = (loc) => loc.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m41);
    await p.goto('http://localhost:5199/history');
    if (!p.url().includes('history')) await p.goto('http://localhost:5199/history');
    await p.waitForTimeout(900);
    const rows = p.getByRole('button', { name: /^Edit / }).filter({ visible: true });
    const normal = await bg(rows.nth(1));
    await p.waitForTimeout(900);
    ok(await tx(rows.first()) < -100, w + ' peeking');
    const peekBg = await bg(rows.first());
    ok(peekBg !== normal, w + ' peek row tinted: ' + peekBg + ' vs ' + normal);
    ok(await bg(rows.nth(1)) === normal, w + ' other row normal');
    if (scheme === 'light') await p.screenshot({ path: D + 'rowtint-light-peek.png' });
    await p.waitForTimeout(1800);
    ok(Math.abs(await tx(rows.first())) < 1, w + ' peek closed');
    ok(await bg(rows.first()) === normal, w + ' back to normal after peek: ' + await bg(rows.first()));
    await swipe(rows.nth(1), -200);
    ok(await tx(rows.nth(1)) < -100, w + ' swiped open');
    ok(await bg(rows.nth(1)) !== normal, w + ' open row tinted');
    ok(await bg(rows.nth(0)) === normal && await bg(rows.nth(2)) === normal, w + ' neighbours normal');
    if (scheme === 'dark') await p.screenshot({ path: D + 'rowtint-dark-open.png' });
    await swipe(rows.nth(1), 200);
    ok(Math.abs(await tx(rows.nth(1))) < 1, w + ' closed');
    ok(await bg(rows.nth(1)) === normal, w + ' back to normal after close');
    const h = await rows.nth(1).evaluate(el => el.getBoundingClientRect().height);
    ok(h === 60, w + ' height ' + h);
    await ctx.close();
  }
  await b.close();
  console.log(errs.length ? 'errors: ' + errs.join(' | ') : 'no errors'); console.log(pass + ' passed, ' + fail + ' failed');
})();
