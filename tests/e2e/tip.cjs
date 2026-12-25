const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
const D = SHOTS;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const dark of [false, true]) {
    const p = await b.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(d => localStorage.setItem('theme', d ? 'dark' : 'light'), dark);
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    const nav = async (u) => { await p.evaluate((x) => { history.pushState({}, '', x); dispatchEvent(new PopStateEvent('popstate')); }, u); await p.waitForTimeout(1100); };
    const tipText = async (loc, shot) => {
      await p.mouse.move(700, 1090); await p.waitForTimeout(450);
      await loc.hover(); { const bb = await loc.boundingBox(); await p.mouse.move(bb.x + bb.width / 2 + 2, bb.y + bb.height / 2 + 1, { steps: 3 }); } await p.waitForTimeout(650);
      const t = p.locator('[data-radix-popper-content-wrapper] [data-state="delayed-open"], [data-radix-popper-content-wrapper] [data-state="instant-open"]').last();
      const txt = (await t.count()) ? (await t.evaluate(e => { const h = [...e.querySelectorAll('[role="tooltip"]')]; h.forEach(x => (x.style.display = 'none')); const v = e.innerText; h.forEach(x => (x.style.display = '')); return v; })).trim() : '';
      if (shot) {
        const bb = await loc.boundingBox();
        await p.screenshot({ path: D + shot, clip: { x: Math.max(0, bb.x - 120), y: Math.max(0, bb.y - 60), width: 420, height: 200 } });
      }
      return txt;
    };
    const tag = dark ? 'd' : 'l';
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1300);
    ok(await p.locator('main [title], nav [title]').count() === 0, tag + ' no native titles on home');
    ok((await tipText(p.getByRole('link', { name: 'History' }).first(), dark ? null : 'tip-rail.png')) === 'History', tag + ' rail tip');
    { const t = await tipText(p.getByRole('link', { name: 'Your account' }).first()); ok(t === 'Your account', tag + ' account tip ' + JSON.stringify(t)); }
    ok(/Hide amounts|Show amounts/.test(await tipText(p.getByRole('button', { name: /amounts/i }).filter({ visible: true }).first(), `tip-eye-${tag}.png`)), tag + ' eye tip');
    { const t = await tipText(p.getByRole('button', { name: /mode$/ }).filter({ visible: true }).first()); ok(/mode/.test(t), tag + ' theme tip ' + JSON.stringify(t)); }
    ok((await tipText(p.getByRole('button', { name: 'Add income' }).filter({ visible: true }).first())) === 'Add income', tag + ' quick action tip');
    { const t = await tipText(p.locator('main button.rounded-full[aria-label^="Edit "]').filter({ visible: true }).first()); ok(t === 'Edit', tag + ' home edit tip ' + JSON.stringify(t)); }
    await nav('/history');
    ok(await p.locator('main [title]').count() === 0, tag + ' no native titles on history');
    const avg = await tipText(p.getByText('Avg per day').locator('xpath=..').locator('span').filter({ hasText: /\$/ }).last(), `tip-avg-${tag}.png`);
    ok(avg.split('\n').length === 3 && avg.includes('$') && avg.includes('៛') && avg.includes('Ks'), tag + ' avg tip 3 lines: ' + JSON.stringify(avg));
    { const t = await tipText(p.locator('main button.rounded-full[aria-label^="Delete "]').filter({ visible: true }).first()); ok(t === 'Delete', tag + ' history delete tip ' + JSON.stringify(t)); }
    await nav('/compare');
    ok(/^Open .* on Home$/.test(await tipText(p.getByRole('link', { name: /^Nov/ }).filter({ visible: true }).first())), tag + ' compare link tip');
    await nav('/income');
    { const t = await tipText(p.locator('main button.rounded-full[aria-label^="Edit "]').filter({ visible: true }).first()); ok(t === 'Edit or delete', tag + ' income tip ' + JSON.stringify(t)); }
    // add expense panel shortcut tip
    await nav('/'); await p.getByRole('button', { name: 'Add expense' }).filter({ visible: true }).first().click(); await p.waitForTimeout(600);
    ok(/^Ctrl \+ [A-Z0-9]$/.test(await tipText(p.getByRole('radio', { name: /Groceries/ }).filter({ visible: true }).first(), dark ? null : 'tip-cat.png')), tag + ' category shortcut tip');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    // masked: avg tip hidden
    await nav('/history');
    await p.getByRole('button', { name: /hide amounts/i }).filter({ visible: true }).first().click(); await p.waitForTimeout(300);
    const avgM = await tipText(p.getByText('Avg per day').locator('xpath=..').locator('span').filter({ hasText: /\$/ }).last());
    ok(avgM === '', tag + ' no avg tip while hidden: ' + JSON.stringify(avgM));
    // keyboard focus opens tip
    await p.getByRole('button', { name: /show amounts/i }).filter({ visible: true }).first().click(); await p.waitForTimeout(200);
    await p.mouse.move(5, 895); await p.waitForTimeout(300);
    await p.getByRole('button', { name: /mode$/ }).filter({ visible: true }).first().focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(600);
    ok(await p.locator('[data-radix-popper-content-wrapper]').count() > 0, tag + ' keyboard focus shows tip');
    await p.close();
  }
  // phone: tap does not open a tip
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const q = await ctx.newPage();
  await q.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await q.goto('http://localhost:5199/history'); await q.waitForTimeout(1300);
  await q.getByRole('button', { name: /amounts/i }).filter({ visible: true }).first().tap(); await q.waitForTimeout(500);
  ok(await q.locator('[role="tooltip"]').count() === 0, 'phone tap shows no tooltip');
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
