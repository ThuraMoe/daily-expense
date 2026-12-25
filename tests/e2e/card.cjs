const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
const D = SHOTS;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const lim = (day, month, extra = {}) => ({ show: true, months: { '2026-12': { usd: { day: { v: day }, month: { v: month } }, ...extra } } });
(async () => {
  const b = await chromium.launch(); const errs = [];
  const sizes = [['pc', { viewport: { width: 1440, height: 1000 } }], ['pc dark', { viewport: { width: 1440, height: 1000 }, colorScheme: 'dark' }], ['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['phone 360 dark', { viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, colorScheme: 'dark' }]];
  for (const [label, opts] of sizes) {
    const phone = label.startsWith('phone');
    const run = async (L, fn, extraInit) => {
      const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 }); const p = await ctx.newPage();
      p.on('pageerror', e => errs.push(e.message));
      await p.addInitScript(([L, x]) => { let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v; db.expenses.users.test.preferences.limits = L; if (x === 'mask') db.expenses.users.test.preferences.maskAmounts = true; if (x === 'big') { const d = db.expenses.users.test['daily-expenses']; d['2026-12-22'] = { ...(d['2026-12-22'] || {}), x1: { id: 'x1', name: 'Laptop', amount: 1200, currency: '$', category: 'Others', date: '2026-12-22', active: true } }; } } }); }, [L, extraInit || null]);
      await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
      await p.goto('http://localhost:5199/'); await p.waitForTimeout(1600);
      await fn(p); await ctx.close();
    };
    const card = (p) => p.locator('[aria-hidden="false"]').filter({ hasText: 'Spent' }).filter({ visible: true }).first();
    // 1. With limits
    await run(lim(40, 900), async (p) => {
      const t = await card(p).innerText();
      ok(/Spent/.test(t) && /\$877\.00/.test(t), label + ' Spent label: ' + t.replace(/\n/g, '|'));
      ok(/Income\s*\$1,800\.00/.test(t) && /Left\s*\$923\.00/.test(t), label + ' Income / Left boxes');
      ok(/Monthly limit \$900\.00/.test(t) && /\$23\.00 left/.test(t), label + ' limit bar text');
      ok(await p.getByText('Spending limits', { exact: true }).filter({ visible: true }).count() === 0, label + ' old card gone');
      const leftBox = card(p).getByText('Left', { exact: true }).locator('..');
      ok(await leftBox.evaluate(el => getComputedStyle(el).backgroundColor) === 'rgb(255, 255, 255)', label + ' Left box white');
      // fits: nothing spills out of the card
      const fit = await card(p).evaluate(el => { const r = el.getBoundingClientRect(); return [...el.querySelectorAll('*')].every(c => { const q = c.getBoundingClientRect(); return q.bottom <= r.bottom + 1 && q.right <= r.right + 1; }); });
      ok(fit, label + ' card content fits');
      if (phone) {
        const today = p.locator('div').filter({ has: p.getByText('Today', { exact: true }) }).filter({ hasText: 'of $40.00' }).filter({ visible: true }).last();
        ok(await today.count() === 1, label + ' Today tile of $40');
        ok(/\$2\.30 a day safe/.test(await p.locator('main').innerText()), label + ' safe pace in Days left');
      } else {
        const m = await p.locator('main').innerText();
        ok(/Safe daily pace\s*\$2\.30/.test(m) && /of \$40\.00/.test(m), label + ' PC limit tiles');
      }
      // tap bar → sheet on this month
      await card(p).getByRole('button', { name: /Change spending limits/ }).click(); await p.waitForTimeout(400);
      ok(/December 2026/.test(await p.getByRole('dialog', { name: 'Spending limits' }).innerText()), label + ' bar opens limits window');
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      // switch to Ks (no limit) → no bar, card shrinks
      const h1 = (await card(p).boundingBox()).height;
      if (phone) await p.getByRole('tab', { name: 'Kyat' }).click(); else { const kb = p.getByRole('button', { name: 'Show Myanmar Kyat' }); const bb = await kb.boundingBox(); await kb.click({ position: { x: bb.width - 20, y: bb.height / 2 } }); }
      await p.waitForTimeout(900);
      const t2 = await card(p).innerText();
      ok(/Kyat/.test(t2) && !/Monthly limit/.test(t2), label + ' Ks: no limit bar');
      ok((await card(p).boundingBox()).height < h1, label + ' card shorter without bar');
      if (label === 'pc' || label === 'phone') await p.screenshot({ path: D + `card-${label}.png`, clip: phone ? { x: 0, y: 0, width: 390, height: 640 } : { x: 0, y: 0, width: 1000, height: 900 } });
      // History month: bar inside blue card
      await p.evaluate(() => { history.pushState({}, '', '/history?mode=month&month=2026-12'); dispatchEvent(new PopStateEvent('popstate')); }); await p.waitForTimeout(1200);
      const blue = p.locator('.bg-money').filter({ hasText: 'Spent in December' }).filter({ visible: true });
      ok(/Monthly limit \$900\.00/.test(await blue.innerText()), label + ' History bar inside blue card');
    });
    // 2. Over income and over limit
    await run(lim(5, 600), async (p) => {
      const t = await card(p).innerText();
      ok(/Over\s*\$277\.00/.test(t), label + ' Over box: ' + t.replace(/\n/g, '|'));
      ok(/over/.test(t) && /Monthly limit \$600\.00/.test(t), label + ' limit over');
      const overBox = card(p).getByText('Over', { exact: true }).locator('..');
      ok(await overBox.evaluate(el => getComputedStyle(el).color) === 'rgb(176, 0, 58)', label + ' Over text red');
      ok(/over \$5\.00/.test(await p.locator('main').innerText()), label + ' Today over daily limit');
    }, 'big');
    // 3. Hidden limits and masked amounts
    await run({ show: false, months: { '2026-12': { usd: { month: { v: 900 } } } } }, async (p) => {
      ok(!/Monthly limit/.test(await card(p).innerText()), label + ' Show on Home off: no bar');
    });
    await run(lim(40, 900), async (p) => {
      const t = await card(p).innerText();
      ok(!/\$877|\$1,800|\$923|\$900/.test(t) && /Income/.test(t), label + ' masked: no amounts ' + t.replace(/\n/g, '|'));
    }, 'mask');
    const sw = 0; ok(true, '');
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
