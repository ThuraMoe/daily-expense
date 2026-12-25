const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
// Home money card: the monthly limit ring. Spent in USD for Dec 2026 is $877.00.
const lim = (usd, extra = {}) => ({ show: true, months: { '2026-12': { ...(usd ? { usd: { month: { v: usd } } } : {}), ...extra } } });
(async () => {
  const b = await chromium.launch(); const errs = [];
  const sizes = [
    ['phone 360', { viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true }],
    ['phone 360 dark', { viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, colorScheme: 'dark' }],
    ['phone 390', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
    ['phone 390 dark', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'dark' }],
    ['pc', { viewport: { width: 1440, height: 1000 } }],
    ['pc dark', { viewport: { width: 1440, height: 1000 }, colorScheme: 'dark' }],
  ];
  for (const [label, opts] of sizes) {
    const phone = label.startsWith('phone');
    const slug = label.replace(/ /g, '-');
    const run = async (L, fn, x) => {
      const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 }); const p = await ctx.newPage();
      p.on('pageerror', e => errs.push(e.message));
      await p.addInitScript(([L, x]) => {
        let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => {
          db = v; const u = db.expenses.users.test; u.preferences.limits = L;
          if (x === 'mask') u.preferences.maskAmounts = true;
          if (x === 'long') { const d = u['daily-expenses']; d['2026-12-22'] = { ...(d['2026-12-22'] || {}),
            k1: { id: 'k1', name: 'Rent', amount: 1250000, currency: 'Ks', category: 'Others', date: '2026-12-22', active: true },
            r1: { id: 'r1', name: 'Rent', amount: 4500000, currency: '៛', category: 'Others', date: '2026-12-22', active: true } }; }
        } });
      }, [L, x || null]);
      await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
      await p.goto('http://localhost:5199/'); await p.waitForTimeout(1600);
      await fn(p); await ctx.close();
    };
    const card = (p) => p.locator('[aria-hidden="false"]').filter({ hasText: 'Spent' }).filter({ visible: true }).first();
    const ring = (p) => card(p).getByRole('button', { name: /^Monthly limit, \d+% used/ });
    const arc = (p) => ring(p).locator('circle').nth(1).getAttribute('stroke');
    const fits = (p) => card(p).evaluate(el => { const r = el.getBoundingClientRect(); return [...el.querySelectorAll('*')].every(c => { const q = c.getBoundingClientRect(); return q.width === 0 || (q.bottom <= r.bottom + 1 && q.right <= r.right + 1 && q.top >= r.top - 1); }); });
    // Gap between the amount's text and the ring (negative = overlap).
    const gap = (p) => card(p).evaluate(el => { const btn = el.querySelector('button[aria-label^="Monthly limit"]'); const amt = btn.previousElementSibling.children[1]; const range = document.createRange(); range.selectNodeContents(amt); const a = range.getBoundingClientRect(); return { gap: btn.getBoundingClientRect().left - a.right, clipped: amt.scrollWidth > amt.clientWidth + 1, ring: btn.getBoundingClientRect().width }; });
    const pillOf = (p, re) => card(p).locator('span.rounded-full').filter({ hasText: re }).first();

    // Under the limit: 877 / 1270 = 69%
    await run(lim(1270), async (p) => {
      ok(await ring(p).count() === 1, label + ' ring shows');
      ok(/69% used/.test(await ring(p).getAttribute('aria-label')), label + ' 69% in label');
      const t = await card(p).innerText();
      ok(/69%/.test(t) && !/of limit/.test(t), label + ' 69% in centre, no "of limit": ' + t.replace(/\n/g, '|'));
      ok(/Monthly limit \$1,270\.00/.test(t), label + ' Monthly limit line');
      ok(/\$393\.00 left/.test(t), label + ' left pill text');
      ok(await arc(p) === '#ffffff', label + ' arc white under 85%');
      const pill = pillOf(p, /left/);
      ok(await pill.evaluate(el => getComputedStyle(el).color) === 'rgb(255, 255, 255)', label + ' left pill white text');
      ok(!/Change spending limits \(Monthly/.test(await card(p).innerHTML()), label + ' old bar gone');
      ok(await fits(p), label + ' card content fits (under)');
      const g = await gap(p); ok(g.gap >= 4 && !g.clipped, label + ' amount clear of ring ' + JSON.stringify(g));
      if (label === 'phone 360') ok(Math.abs(g.ring - 80) <= 2, label + ' ring 80px: ' + g.ring);
      if (label === 'pc') ok(Math.abs(g.ring - 104) <= 2, label + ' ring 104px: ' + g.ring);
      await p.screenshot({ path: SHOTS + `ring-under-${slug}.png`, clip: phone ? { x: 0, y: 0, width: opts.viewport.width, height: 520 } : { x: 0, y: 0, width: 1100, height: 560 } });
      // Tap the ring → the limits window on December
      await ring(p).click(); await p.waitForTimeout(600);
      ok(/December 2026/.test(await p.getByRole('dialog', { name: 'Spending limits' }).innerText()), label + ' ring opens limits window');
    });
    // Near: 877 / 1000 = 88%
    await run(lim(1000), async (p) => {
      ok(/88% used/.test(await ring(p).getAttribute('aria-label')), label + ' 88%');
      ok(await arc(p) === '#ffc04d', label + ' arc amber 85-100%');
      ok(/\$123\.00 left/.test(await card(p).innerText()), label + ' near pill left');
    });
    // Over: 877 / 600 = 146%
    await run(lim(600), async (p) => {
      const t = await card(p).innerText();
      ok(/146% used/.test(await ring(p).getAttribute('aria-label')) && /146%/.test(t) && /of limit/.test(t), label + ' 146% of limit: ' + t.replace(/\n/g, '|'));
      ok(await arc(p) === '#ff7a9c', label + ' arc pink over');
      const len = await ring(p).locator('circle').nth(1).evaluate(c => { const [a] = c.getAttribute('stroke-dasharray').split(' ').map(Number); return a / (2 * Math.PI * Number(c.getAttribute('r'))); });
      ok(Math.abs(len - 1) < 0.01, label + ' arc full when over: ' + len);
      ok(/↑ \$277\.00 over/.test(t), label + ' over pill text');
      const pill = pillOf(p, /over/);
      ok(await pill.evaluate(el => getComputedStyle(el).color) === 'rgb(176, 0, 58)' && await pill.evaluate(el => getComputedStyle(el).backgroundColor) === 'rgb(255, 227, 234)', label + ' over pill pink');
      ok(await fits(p), label + ' card content fits (over)');
      await p.screenshot({ path: SHOTS + `ring-over-${slug}.png`, clip: phone ? { x: 0, y: 0, width: opts.viewport.width, height: 520 } : { x: 0, y: 0, width: 1100, height: 560 } });
    });
    // No limit: no ring, no limit line
    await run(lim(0), async (p) => {
      const t = await card(p).innerText();
      ok(await ring(p).count() === 0 && !/Monthly limit/.test(t), label + ' no limit: no ring');
      ok(await fits(p), label + ' card fits (no limit)');
    });
    // Show on Home off: no ring
    await run({ show: false, months: { '2026-12': { usd: { month: { v: 600 } } } } }, async (p) => {
      ok(await ring(p).count() === 0, label + ' Show on Home off: no ring');
    });
    // Range: no ring
    await run(lim(600), async (p) => {
      ok(await ring(p).count() === 1, label + ' month has ring before range');
      await p.getByRole('button', { name: /^Period:/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(400);
      const pop = p.locator('[data-radix-popper-content-wrapper]');
      await pop.getByRole('tab', { name: 'Range' }).click();
      await pop.getByRole('button', { name: 'Last 6 months' }).click(); await p.waitForTimeout(1000);
      ok(/Jul – Dec 2026/.test(await p.locator('main').innerText()), label + ' range picked');
      ok(await p.getByRole('button', { name: /^Monthly limit, \d+% used/ }).count() === 0, label + ' range: no ring');
    });
    // Hide amounts: money hidden, % still shown
    await run(lim(1270), async (p) => {
      const t = await card(p).innerText();
      ok(!/\$877|\$1,270|\$393/.test(t) && /69%/.test(t) && /Monthly limit \$/.test(t) && / left/.test(t), label + ' masked: amounts hidden, % shown: ' + t.replace(/\n/g, '|'));
    }, 'mask');
    // Long amounts in Kyat and Riel never run under the ring
    await run(lim(600, { mmk: { month: { v: 1000000 } }, khr: { month: { v: 9000000 } } }), async (p) => {
      for (const [name, re] of [['Kyat', /Ks/], ['Riel', /៛/]]) {
        if (phone) await p.getByRole('tab', { name }).click();
        else { const full = name === 'Kyat' ? 'Show Myanmar Kyat' : 'Show Cambodian Riel'; const kb = p.getByRole('button', { name: full }); const bb = await kb.boundingBox(); await kb.click({ position: { x: bb.width - 20, y: bb.height / 2 } }); }
        await p.waitForTimeout(900);
        const t = await card(p).innerText();
        ok(re.test(t) && await ring(p).count() === 1, label + ' ' + name + ' ring: ' + t.replace(/\n/g, '|'));
        const g = await gap(p); ok(g.gap >= 4 && !g.clipped, label + ' ' + name + ' long amount clear of ring ' + JSON.stringify(g));
        ok(await fits(p), label + ' ' + name + ' card fits');
        if (name === 'Kyat') await p.screenshot({ path: SHOTS + `ring-kyat-${slug}.png`, clip: phone ? { x: 0, y: 0, width: opts.viewport.width, height: 520 } : { x: 0, y: 0, width: 1100, height: 560 } });
      }
    }, 'long');
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
