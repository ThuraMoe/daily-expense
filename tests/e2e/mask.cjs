const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, h, tag] of [[1440, 900, 'pc'], [390, 844, 'ph']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1200);
    await p.getByRole('button', { name: /hide amounts/i }).filter({ visible: true }).first().click(); await p.waitForTimeout(300);
    for (const path of ['/', '/?month=2026-11', '/history', '/history?mode=year', '/history?mode=day&date=2026-12-17', '/income', '/compare', '/settings']) {
      if (path !== '/') { await p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, path); await p.waitForTimeout(1200); }
      // Money with digits still showing: $12, ៛1,000, Ks500, 12 Ks
      const leaks = await p.evaluate(() => {
        const out = [];
        const walk = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
        let n; while ((n = walk.nextNode())) {
          const el = n.parentElement; if (!el || !el.offsetParent) continue;
          const t = n.textContent;
          if (/[$៛]\s?\d|Ks\s?\d|\d\s?Ks/.test(t)) out.push(t.trim().slice(0, 40));
        }
        const titles = [...document.querySelectorAll('[title]')].map(e => e.getAttribute('title')).filter(t => /[$៛]\s?\d|Ks\s?\d/.test(t));
        return out.concat(titles.map(t => 'title: ' + t));
      });
      ok(leaks.length === 0, `${tag} ${path} leaks: ${leaks.slice(0, 4).join(' | ')}`);
    }
    // delete dialog on history (PC has a delete button per row)
    if (tag === 'pc') {
      await p.evaluate(() => { history.pushState({}, '', '/history'); dispatchEvent(new PopStateEvent('popstate')); }); await p.waitForTimeout(1200);
      const names = await p.locator('main button[aria-label]').evaluateAll(bs => [...new Set(bs.map(b => b.getAttribute('aria-label').split(' ')[0]))]);
      console.log('row buttons:', names.join(','));
      await p.getByRole('button', { name: /^Delete/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(400);
      const d = await p.getByText(/cannot be undone/).first().locator('xpath=..').innerText();
      ok(!/[$៛]\s?\d|Ks\s?\d/.test(d), 'delete dialog masked: ' + d.slice(0, 80));
      await p.keyboard.press('Escape');
      await p.screenshot({ path: SHOTS + 'mask-history.png', clip: { x: 0, y: 0, width: 1440, height: 420 } });
    }
    await p.close();
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
