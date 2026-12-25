const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
const D = SHOTS;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [label, opts] of [['pc', { viewport: { width: 1440, height: 1000 } }], ['pc dark', { viewport: { width: 1440, height: 1000 }, colorScheme: 'dark' }], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['phone dark', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'dark' }]]) {
    const ctx = await b.newContext({ ...opts, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date('2026-12-22T10:00:00') });
    const phone = label.startsWith('phone'); const tag = label;
    const status = p.getByRole('status').filter({ hasText: 'totals' });
    const dbActive = (date, name) => p.evaluate(([d, n]) => { const day = window.__DB.expenses.users.test['daily-expenses'][d]; const e = Object.values(day).find(x => x.name === n); return e.active; }, [date, name]);
    await p.goto('http://localhost:5199/history?mode=day&date=2026-12-21'); await p.waitForTimeout(1500);
    const rowName = 'Entertainment';
    if (phone) {
      const row = p.getByRole('button', { name: `Edit ${rowName}` }).first();
      const bx = await row.boundingBox(); const cdp = await ctx.newCDPSession(p);
      const x0 = bx.x + bx.width - 20, y0 = bx.y + bx.height / 2;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - 20 * i, y: y0 }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(400);
      const dc = p.getByRole('button', { name: `Don't count ${rowName} in totals` });
      ok(await dc.isVisible(), tag + ' swipe shows Don\'t count');
      const t = await dc.innerText(); ok(/Don.t count/.test(t), tag + ' button text: ' + t);
      const bb = await dc.boundingBox(); ok(bb.height >= 50 && bb.width >= 74, tag + ' button size ' + JSON.stringify(bb));
      const st = await dc.evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]); ok(st[0] !== st[1], tag + ' colours ' + st);
      await p.locator('main').screenshot({ path: D + `dc-${label.replace(' ', '-')}-swipe.png`, clip: undefined }).catch(() => {});
      await p.screenshot({ path: D + `dc-${label.replace(' ', '-')}-swipe.png`, clip: { x: 0, y: bb.y - 40, width: 390, height: 140 } });
      await dc.click();
    } else {
      await p.getByRole('button', { name: `Don't count ${rowName} in totals` }).filter({ visible: true }).first().click();
    }
    await p.waitForTimeout(500);
    ok(await status.isVisible(), tag + ' message shows');
    ok(/Entertainment won.t count in totals/.test(await status.innerText()), tag + ' message text: ' + await status.innerText());
    ok((await dbActive('2026-12-21', rowName)) === false, tag + ' saved as not counted');
    if (phone) { const sb = await status.boundingBox(); const bar = await p.locator('[data-bottom-bar]').boundingBox(); ok(sb.y + sb.height <= bar.y, tag + ' message above bottom bar'); }
    await p.screenshot({ path: D + `dc-${label.replace(' ', '-')}-toast.png` });
    // Undo
    await status.getByRole('button', { name: 'Undo' }).click(); await p.waitForTimeout(500);
    ok((await dbActive('2026-12-21', rowName)) !== false, tag + ' Undo counts it again');
    ok(!(await status.isVisible().catch(() => false)), tag + ' message closes after Undo');
    // auto close after 4s
    if (!phone) {
      await p.getByRole('button', { name: `Don't count ${rowName} in totals` }).filter({ visible: true }).first().click(); await p.waitForTimeout(400);
      ok(await status.isVisible(), tag + ' message again');
      await p.clock.runFor(4200); await p.waitForTimeout(300);
      ok(!(await status.isVisible().catch(() => false)), tag + ' closes by itself');
      const cnt = p.getByRole('button', { name: `Count ${rowName} in totals` }).filter({ visible: true }).first();
      ok(await cnt.isVisible(), tag + ' row now offers Count');
      await p.mouse.move(5, 5); await p.waitForTimeout(100); await cnt.hover(); await p.clock.runFor(800); await p.waitForTimeout(300); console.log('tips', await p.getByRole('tooltip').allInnerTexts());
      ok(await p.getByRole('tooltip').filter({ hasText: 'Count in totals' }).count() > 0, tag + ' tooltip Count in totals');
      await cnt.click(); await p.waitForTimeout(400);
      ok(/counts in totals again/.test(await status.innerText()), tag + ' count message');
      // Home
      await p.goto('http://localhost:5199/'); await p.waitForTimeout(1500);
      const hb = p.getByRole('button', { name: /^Don't count .* in totals$/ }).filter({ visible: true }).first();
      if (await hb.count()) { await hb.click(); await p.waitForTimeout(400); ok(/won.t count in totals/.test(await status.innerText()), tag + ' Home message'); await status.getByRole('button', { name: 'Undo' }).click(); }
    }
    await ctx.close();
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
