const { chromium } = require('playwright');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const focused = (p) => p.evaluate(() => document.activeElement?.getAttribute('aria-label'));
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [label, opts] of [['pc', { viewport: { width: 1440, height: 1000 } }], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    const cdp = await ctx.newCDPSession(p);
    const swipe = async (loc, dx) => {
      const bx = await loc.boundingBox(); const x0 = bx.x + bx.width / 2, y0 = bx.y + bx.height / 2;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (dx * i) / 8, y: y0 }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500);
    };
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1200);
    await p.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(600);
    const name = p.getByLabel('Name (optional)');
    // click Day before while in Name
    await name.click(); await p.getByRole('dialog', { name: 'Add expense' }).getByRole('button', { name: 'Day before' }).click(); await p.waitForTimeout(300);
    ok((await focused(p)) === 'Amount', label + ' after ‹ click: Amount (' + await focused(p) + ')');
    await name.click(); await p.getByRole('dialog', { name: 'Add expense' }).getByRole('button', { name: 'Day after' }).click(); await p.waitForTimeout(300);
    ok((await focused(p)) === 'Amount', label + ' after › click: Amount');
    // keyboard: Enter on the arrow keeps working and focuses Amount
    await p.getByRole('dialog', { name: 'Add expense' }).getByRole('button', { name: 'Day after' }).focus(); await p.keyboard.press('Space'); await p.waitForTimeout(300);
    ok((await focused(p)) === 'Amount', label + ' after keyboard arrow: Amount');
    // date picker
    await p.getByRole('dialog', { name: 'Add expense' }).getByRole('button', { name: 'Pick a date' }).click(); await p.waitForTimeout(400);
    const day = p.getByRole('dialog').last().getByRole('button', { name: /^1[05]\b|15|10/ }).first();
    if (await day.count()) { await day.click(); await p.waitForTimeout(200); const confirm = p.getByRole('dialog').last().getByRole('button', { name: /^Use / }); if (await confirm.count()) await confirm.first().click(); await p.waitForTimeout(400); }
    ok((await focused(p)) === 'Amount', label + ' after picker: Amount (' + await focused(p) + ')');
    if (label === 'phone') {
      await name.tap(); await swipe(p.getByRole('dialog', { name: 'Add expense' }).getByRole('button', { name: 'Pick a date' }).locator('xpath=..'), 120);
      ok((await focused(p)) === 'Amount', label + ' after swipe: Amount (' + await focused(p) + ')');
    }
    // typing right away goes into Amount
    await p.getByRole('dialog', { name: 'Add expense' }).getByRole('button', { name: 'Day before' }).click(); await p.waitForTimeout(300);
    await p.keyboard.type('7'); ok((await p.getByLabel('Amount', { exact: true }).inputValue()).endsWith('7'), label + ' typing goes into Amount: ' + await focused(p) + ' ' + await p.getByLabel('Amount', { exact: true }).inputValue());
    await ctx.close();
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
