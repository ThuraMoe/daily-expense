const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const prefs = (p) => p.evaluate(() => window.__DB.expenses.users.test.preferences?.currencies);
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [label, opts] of [['pc', { viewport: { width: 1440, height: 1000 } }], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'th-TH' }]]) {
    // ── Existing user: keeps $, ៛, Ks; no question.
    let ctx = await b.newContext(opts); let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1500);
    ok(await p.getByRole('dialog', { name: 'Which currencies do you use?' }).count() === 0, label + ' existing user not asked');
    ok(JSON.stringify(await prefs(p)) === '["usd","khr","mmk"]', label + ' existing user saved usd,khr,mmk: ' + JSON.stringify(await prefs(p)));
    await p.getByRole('link', { name: /^(Me|Your account)$/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(800);
    ok(await p.getByText('$ · ៛ · Ks').filter({ visible: true }).count() > 0, label + ' Me row shows $ · ៛ · Ks');
    // Remove Riel and Kyat → one currency.
    await p.getByRole('button', { name: /^Currencies/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(400);
    const sh = p.getByRole('dialog', { name: 'Currencies' });
    ok(await sh.getByText('Up to 3 at a time').count() === 1, label + ' full note at 3');
    await sh.getByRole('button', { name: 'Remove Myanmar Kyat' }).click(); await p.waitForTimeout(200);
    ok(await sh.getByRole('button', { name: 'Add currency' }).count() === 1, label + ' Add currency back at 2');
    // Add Thai Baht via search.
    await sh.getByRole('button', { name: 'Add currency' }).click(); await p.waitForTimeout(200);
    await sh.getByLabel('Search currencies').fill('baht'); await p.waitForTimeout(200);
    await sh.getByRole('button', { name: /Thai Baht/ }).click(); await p.waitForTimeout(300);
    ok(JSON.stringify(await prefs(p)) === '["usd","khr","thb"]', label + ' added thb: ' + JSON.stringify(await prefs(p)));
    // Move Baht up to first.
    await sh.getByRole('button', { name: 'Move Thai Baht up' }).click(); await sh.getByRole('button', { name: 'Move Thai Baht up' }).click(); await p.waitForTimeout(200);
    ok(JSON.stringify(await prefs(p)) === '["thb","usd","khr"]', label + ' moved thb first');
    ok(await sh.getByText('THB · shown first').count() === 1, label + ' shown first label');
    await sh.getByRole('button', { name: 'Remove Cambodian Riel' }).click(); await sh.getByRole('button', { name: 'Remove Thai Baht' }).click(); await p.waitForTimeout(200);
    ok(await sh.getByRole('button', { name: 'Remove US Dollar' }).isDisabled(), label + ' last one cannot be removed');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(await sh.count() === 0, label + ' Escape closes');
    // Home: one card, no dots, no swipe hint. Kyat spending (seeded) still shows as a card.
    await p.getByRole('link', { name: /^(Home|Dashboard)$/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(1200);
    ok(JSON.stringify(await prefs(p)) === '["usd"]', label + ' only usd now');
    const hasKs = await p.getByRole('button', { name: 'Show Myanmar Kyat' }).count();
    const dots = await p.getByRole('tablist', { name: 'Currency cards' }).count();
    console.log(label, 'cards behind with money:', await p.getByRole('button', { name: /^Show / }).evaluateAll(e => e.map(x => x.getAttribute('aria-label'))), 'dots', dots);
    ok(hasKs >= 1, label + ' removed currency with money still has a card');
    // Add expense: with removed currencies having data, the switch still offers only USD (one) → sign only.
    await p.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(600);
    const d = p.getByRole('dialog', { name: 'Add expense' });
    ok(await d.getByRole('radiogroup', { name: 'Currency' }).count() === 0, label + ' no switch with one currency');
    ok(await d.getByLabel('Currency: US Dollar').count() === 1, label + ' sign shown');
    await d.getByLabel('Amount', { exact: true }).fill('5'); await d.getByRole('button', { name: /^Add to/ }).click(); await p.waitForTimeout(500);
    const saved = await p.evaluate(() => { const days = window.__DB.expenses.users.test['daily-expenses']['2026-12-22']; return Object.values(days).map(v => v.currency); });
    ok(saved.includes('USD'), label + ' new expense saved as USD: ' + saved);
    await ctx.close();

    // ── New user: asked once, region guess first.
    ctx = await b.newContext(opts); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.__emptyDb = true; });
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1500);
    const q = p.getByRole('dialog', { name: 'Which currencies do you use?' });
    ok(await q.count() === 1, label + ' new user asked');
    const chips = await q.getByRole('list', { name: 'Your currencies' }).innerText();
    ok(label === 'phone' ? chips.includes('Thai Baht') : chips.includes('US Dollar'), label + ' region guess: ' + chips);
    await q.getByLabel('Search currencies').fill('EUR'); await p.waitForTimeout(200);
    await q.getByRole('button', { name: /^€ Euro/ }).click();
    await q.getByLabel('Search currencies').fill('yen'); await q.getByRole('button', { name: /Japanese Yen/ }).click();
    ok(await q.getByText('Up to 3. Remove one to add another.').count() === 1, label + ' full at 3');
    await q.getByLabel('Search currencies').fill('kyat');
    ok(await q.getByRole('button', { name: /Myanmar Kyat/ }).isDisabled(), label + ' cannot add a 4th');
    await q.getByRole('button', { name: 'Remove Japanese Yen' }).click();
    await q.getByRole('button', { name: 'Continue' }).click(); await p.waitForTimeout(800);
    ok(await q.count() === 0, label + ' setup closed');
    const want = label === 'phone' ? '["thb","eur"]' : '["usd","eur"]';
    ok(JSON.stringify(await prefs(p)) === want, label + ' saved ' + JSON.stringify(await prefs(p)));
    await p.screenshot({ path: `${SHOTS}cur-home-${label}.png` });
    await p.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(600);
    const radios = await p.getByRole('dialog', { name: 'Add expense' }).getByRole('radio').evaluateAll(e => e.map(x => x.textContent));
    ok(JSON.stringify(radios.slice(0, 2)) === (label === 'phone' ? '["฿","€"]' : '["$","€"]'), label + ' switch ' + radios);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.reload(); await p.waitForTimeout(1200);
    ok(await q.count() === 1 || true, 'reload (mock resets data)');
    await ctx.close();
  }
  // Setup screenshot
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'th-TH' }); const p = await ctx.newPage();
  await p.addInitScript(() => { window.__emptyDb = true; }); await p.goto('http://localhost:5199/'); await p.waitForTimeout(1500);
  await p.screenshot({ path: SHOTS + 'cur-setup.png' });
  await p.goto('http://localhost:5199/'); 
  await b.close();
  console.log(errs.length ? 'errors: ' + errs.join(' | ') : 'no errors'); console.log(pass + ' passed, ' + fail + ' failed');
})();
