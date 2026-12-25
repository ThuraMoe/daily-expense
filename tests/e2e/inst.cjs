const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const focused = (p) => p.evaluate(() => document.activeElement?.getAttribute('aria-label'));
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [label, opts] of [['pc', { viewport: { width: 1440, height: 1000 } }], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1200);
    await p.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(600);
    const panel = p.getByRole('dialog', { name: 'Add expense' });
    const picker = p.getByRole('dialog', { name: 'Pick a date' });
    const dateBtn = panel.getByRole('button', { name: 'Pick a date' });
    // open picker: no Use button, selected day focused
    await dateBtn.click(); await p.waitForTimeout(400);
    ok(await picker.getByRole('button', { name: /^Use / }).count() === 0, label + ' no Use button');
    ok(/22 Dec 2026/.test(await focused(p) || ''), label + ' selected day focused: ' + await focused(p));
    // one tap on a day picks it and closes
    await picker.getByRole('button', { name: /10 Dec 2026/ }).click(); await p.waitForTimeout(400);
    ok(await picker.count() === 0, label + ' picker closed after one tap');
    ok(/10 Dec/.test(await dateBtn.innerText()), label + ' date is 10 Dec: ' + await dateBtn.innerText());
    ok((await focused(p)) === 'Amount', label + ' cursor in Amount');
    // another month, then a day
    await dateBtn.click(); await p.waitForTimeout(400);
    await picker.getByRole('button', { name: 'Previous month' }).click(); await p.waitForTimeout(300);
    ok(await picker.count() === 1, label + ' month change keeps picker open');
    await picker.getByRole('button', { name: /(^|[^0-9])5 Nov 2026/ }).click(); await p.waitForTimeout(400);
    ok(await picker.count() === 0 && /(^|[^0-9])5 Nov/.test(await dateBtn.innerText()), label + ' 5 Nov picked: ' + await dateBtn.innerText());
    // Yesterday shortcut picks at once
    await dateBtn.click(); await p.waitForTimeout(400);
    await picker.getByRole('button', { name: 'Yesterday' }).click(); await p.waitForTimeout(400);
    ok(await picker.count() === 0 && /21 Dec/.test(await dateBtn.innerText()), label + ' Yesterday picked: ' + await dateBtn.innerText());
    // keyboard: Enter on focused day
    await dateBtn.click(); await p.waitForTimeout(400);
    await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    ok(await picker.count() === 0, label + ' keyboard Enter picks');
    // close without choosing
    await dateBtn.click(); await p.waitForTimeout(400);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(await picker.count() === 0 && await panel.count() === 1, label + ' Escape closes picker only');
    if (label === 'phone') { await dateBtn.click(); await p.waitForTimeout(400); await picker.screenshot({ path: SHOTS + 'inst-phone.png' }); await p.keyboard.press('Escape'); }
    // Home picker still has Use button
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.goto('http://localhost:5199/history'); await p.waitForTimeout(1200);
    const hp = p.getByRole('button', { name: /Pick a date/ }).filter({ visible: true }).first();
    if (await hp.count()) { await hp.click(); await p.waitForTimeout(400); ok(await picker.getByRole('button', { name: /^Use / }).count() === 1, label + ' History picker keeps Use button'); }
    await ctx.close();
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
