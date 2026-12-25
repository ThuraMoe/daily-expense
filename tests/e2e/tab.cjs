const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
const D = SHOTS;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const name = (p) => p.evaluate(() => { const a = document.activeElement; return a.getAttribute('aria-label') || a.getAttribute('placeholder') || a.textContent.trim().slice(0, 20); });
(async () => {
  const b = await chromium.launch();
  for (const [w, h, dark] of [[1440, 900, false], [1440, 900, true], [1024, 768, false], [768, 1024, false]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await p.addInitScript(d => localStorage.setItem('theme', d ? 'dark' : 'light'), dark);
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1200);
    await p.getByRole('button', { name: 'Add expense' }).filter({ visible: true }).first().click(); await p.waitForTimeout(600);
    const tag = `${w}${dark ? ' dark' : ''}`;
    ok((await name(p)) === 'Amount', tag + ' opens in Amount: ' + await name(p));
    await p.keyboard.type('2.5'); await p.keyboard.press('Tab');
    const n = await name(p); ok(/name/i.test(n), tag + ' Tab from Amount goes to Name: ' + n);
    await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Shift+Tab');
    ok(['US Dollar', 'Cambodian Riel', 'Myanmar Kyat'].includes(await name(p)), tag + ' Shift+Tab reaches currency: ' + await name(p));
    // currency box sits left of amount, inside the blue box, no overflow
    const r = await p.evaluate(() => {
      const inp = document.querySelector('input[aria-label="Amount"]'); const g = document.querySelector('[role="radiogroup"][aria-label="Currency"]');
      const box = inp.parentElement.getBoundingClientRect(), ib = inp.getBoundingClientRect(), gb = g.getBoundingClientRect();
      return { left: gb.right <= ib.left, inside: gb.left >= box.left && gb.right <= box.right && ib.right <= box.right, visible: g.offsetParent !== null, count: document.querySelectorAll('[role="radiogroup"][aria-label="Currency"]').length, inpW: ib.width };
    });
    ok(r.left && r.inside && r.visible && r.count === 1 && r.inpW > 80, tag + ' layout ' + JSON.stringify(r));
    // switch currency by click and add
    await p.getByRole('radio', { name: 'Myanmar Kyat', exact: true }).click();
    ok((await p.getByRole('radio', { name: 'Myanmar Kyat', exact: true }).getAttribute('aria-checked')) === 'true', tag + ' Ks selected');
    await p.getByRole('radio', { name: 'US Dollar', exact: true }).click();
    if (w === 1440) await p.locator('input[aria-label="Amount"]').locator('xpath=../..').screenshot({ path: D + `tab-${dark ? 'd' : 'l'}.png` });
    await p.locator('input[aria-label="Amount"]').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
    ok((await name(p)) === 'Amount', tag + ' back in Amount after adding: ' + await name(p));
    ok(await p.getByText('Just added').count() > 0, tag + ' item added');
    await p.close();
  }
  // phone unchanged: one currency switch, left of amount
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const q = await ctx.newPage(); await q.goto('http://localhost:5199/'); await q.waitForTimeout(1200);
  await q.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().tap(); await q.waitForTimeout(600);
  const pr = await q.evaluate(() => { const inp = document.querySelector('input[aria-label="Amount"]'); const g = document.querySelector('[role="radiogroup"][aria-label="Currency"]'); return { n: document.querySelectorAll('[role="radiogroup"][aria-label="Currency"]').length, left: g.getBoundingClientRect().right <= inp.getBoundingClientRect().left, sw: document.documentElement.scrollWidth }; });
  ok(pr.n === 1 && pr.left && pr.sw <= 390, 'phone layout ' + JSON.stringify(pr));
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
