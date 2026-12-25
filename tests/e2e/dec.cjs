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
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1200);
    await p.getByRole('button', { name: /Add expense/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(600);
    const amt = p.getByLabel('Amount', { exact: true });
    ok((await focused(p)) === 'Amount', label + ' starts in Amount');
    await p.keyboard.type('12.5'); await p.waitForTimeout(150);
    ok((await focused(p)) === 'Amount', label + ' one decimal: stays in Amount');
    await p.keyboard.type('0'); await p.waitForTimeout(150);
    ok((await focused(p)) === 'Name (optional)', label + ' two decimals: moves to Name (' + await focused(p) + ')');
    ok((await amt.inputValue()) === '12.50', label + ' amount kept 12.50: ' + await amt.inputValue());
    await p.keyboard.type('Lunch'); await p.waitForTimeout(100);
    ok((await p.getByLabel('Name (optional)').inputValue()) === 'Lunch', label + ' typing goes into Name');
    // whole numbers: no jump
    await amt.click(); await amt.fill(''); await p.keyboard.type('5000'); await p.waitForTimeout(150);
    ok((await focused(p)) === 'Amount', label + ' whole number stays in Amount');
    // deleting back to two decimals does not jump
    await amt.fill('3.456'); await amt.focus(); await p.keyboard.press('End'); await p.keyboard.press('Backspace'); await p.waitForTimeout(150);
    ok((await focused(p)) === 'Amount', label + ' backspace to 2 decimals stays');
    // Enter still saves straight from Name
    await amt.fill(''); await amt.focus(); await p.keyboard.type('1.25'); await p.waitForTimeout(150);
    const before = await p.locator('ul[aria-label^="Expenses on"] li').count();
    await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    ok((await p.locator('ul[aria-label^="Expenses on"] li').count()) === before + 1, label + ' Enter in Name saves');
    ok((await focused(p)) === 'Amount', label + ' back in Amount after save');
    await ctx.close();
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
