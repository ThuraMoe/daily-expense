const { chromium } = require('playwright');
const SHOTS = require('path').join(__dirname, 'screenshots') + '/'; require('fs').mkdirSync(SHOTS, { recursive: true });
const S = SHOTS.slice(0, -1);
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, h, tag, dark] of [[360, 780, 'ph360', false], [390, 844, 'ph390', false], [360, 780, 'ph360d', true], [390, 844, 'ph390d', true], [1440, 900, 'pc', false], [1440, 900, 'pcd', true]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.addInitScript(d => localStorage.setItem('theme', d ? 'dark' : 'light'), dark);
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    await p.goto('http://localhost:5199/compare'); await p.waitForTimeout(1500);
    const btn = p.locator('button[aria-controls^="compare-cat-filter-"]').filter({ visible: true });
    ok(await btn.count() === 1, `${tag} one visible filter button`);
    const sec = p.locator('main section').filter({ has: p.getByRole('heading', { name: 'By category' }) }).filter({ visible: true }).first();
    const totals = p.locator('main section').filter({ has: p.getByRole('heading', { name: /Totals per month/ }) }).first();
    const totalsBefore = await totals.innerText();
    ok(await btn.getAttribute('aria-expanded') === 'false', `${tag} closed by default`);
    const panelId = await btn.getAttribute('aria-controls');
    ok(await p.locator('#' + panelId).count() === 0, `${tag} no panel when closed`);
    await btn.click(); await p.waitForTimeout(200);
    ok(await btn.getAttribute('aria-expanded') === 'true', `${tag} opens`);
    const panel = p.locator('#' + panelId);
    ok(await panel.isVisible(), `${tag} panel visible`);
    const chips = panel.locator('button[aria-pressed]');
    const names = (await chips.allInnerTexts()).map(t => t.trim());
    console.log(tag, 'chips:', names.join(', '));
    ok(names[0] === 'All' && names.length > 3, `${tag} All first and categories`);
    ok(await chips.first().getAttribute('aria-pressed') === 'true', `${tag} All pressed at start`);
    const geo = await panel.evaluate(el => {
      const r = [...el.querySelectorAll('button')].map(b => b.getBoundingClientRect());
      return { sw: el.scrollWidth, cw: el.clientWidth, page: document.documentElement.scrollWidth, vw: innerWidth,
        out: r.filter(x => x.left < 0 || x.right > innerWidth).length, minH: Math.min(...r.map(x => x.height)) };
    });
    ok(geo.sw <= geo.cw, `${tag} panel no sideways scroll ${geo.sw}/${geo.cw}`);
    ok(geo.page <= geo.vw, `${tag} page no sideways scroll ${geo.page}/${geo.vw}`);
    ok(geo.out === 0, `${tag} all chips inside viewport (${geo.out} out)`);
    if (w < 768) ok(geo.minH >= 40, `${tag} chip height ${geo.minH}`);
    const cats = names.slice(1);
    const secText = async () => { const t = await sec.innerText(); return t; };
    const allText = await secText();
    if (tag === 'ph390' || tag === 'pc') await p.screenshot({ path: `${S}/cmpfilter-${tag}-open.png`, fullPage: tag === 'ph390' });
    // pick one
    await chips.filter({ hasText: cats[1] }).click(); await p.waitForTimeout(150);
    ok(await chips.filter({ hasText: cats[1] }).getAttribute('aria-pressed') === 'true', `${tag} chip pressed`);
    ok(await chips.first().getAttribute('aria-pressed') === 'false', `${tag} All unpressed`);
    // close via button, check list
    await btn.click(); await p.waitForTimeout(150);
    ok(await p.locator('#' + panelId).count() === 0, `${tag} closes`);
    ok((await btn.innerText()).includes('Filter · 1'), `${tag} badge 1: ${await btn.innerText()}`);
    let t = await secText();
    ok(t.includes(cats[1]) && cats.filter((c, i) => i !== 1).every(c => !t.includes(c)), `${tag} only ${cats[1]} shown`);
    ok(t.includes(`Showing 1 of ${cats.length} categories`), `${tag} showing line`);
    // pick second (keyboard Escape to close)
    await btn.click(); await p.waitForTimeout(150);
    await chips.filter({ hasText: cats[cats.length - 1] }).click(); await p.waitForTimeout(150);
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    ok(await btn.getAttribute('aria-expanded') === 'false', `${tag} Escape closes`);
    ok((await btn.innerText()).includes('Filter · 2'), `${tag} badge 2`);
    t = await secText();
    const want = [cats[1], cats[cats.length - 1]];
    ok(want.every(c => t.includes(c)) && cats.filter(c => !want.includes(c)).every(c => !t.includes(c)), `${tag} only two shown`);
    ok(await totals.innerText() === totalsBefore, `${tag} totals unchanged`);
    if (tag === 'ph390d') await p.screenshot({ path: `${S}/cmpfilter-ph390d-filtered.png`, fullPage: true });
    // masked
    if (tag === 'ph390' || tag === 'pc') {
      await p.getByRole('button', { name: /hide amounts/i }).filter({ visible: true }).first().click(); await p.waitForTimeout(300);
      const leaks = await p.evaluate(() => {
        const out = []; const walk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); let n;
        while ((n = walk.nextNode())) { const el = n.parentElement; if (!el || !el.offsetParent) continue; if (/[$៛]\s?\d|Ks\s?\d|\d\s?Ks/.test(n.textContent)) out.push(n.textContent.trim()); }
        return out;
      });
      ok(leaks.length === 0, `${tag} masked: ${leaks.slice(0, 3).join(' | ')}`);
      await p.getByRole('button', { name: /show amounts/i }).filter({ visible: true }).first().click().catch(() => {}); await p.waitForTimeout(200);
    }
    // All resets
    await btn.click(); await p.waitForTimeout(150);
    await chips.first().click(); await p.waitForTimeout(150);
    ok(await chips.first().getAttribute('aria-pressed') === 'true', `${tag} All pressed after reset`);
    ok((await btn.innerText()).trim().startsWith('Filter') && !(await btn.innerText()).includes('·'), `${tag} badge gone`);
    t = await secText();
    ok(cats.every(c => t.includes(c)), `${tag} all categories back`);
    // Show all link
    await chips.filter({ hasText: cats[0] }).click(); await btn.click(); await p.waitForTimeout(150);
    await sec.getByRole('button', { name: 'Show all' }).click(); await p.waitForTimeout(150);
    t = await secText();
    ok(cats.every(c => t.includes(c)) && !t.includes('Showing'), `${tag} Show all resets`);
    // currency change drops categories with no spending
    if (tag === 'pc') {
      const radios = p.getByRole('radio').filter({ visible: true });
      const enabled = []; for (let i = 0; i < await radios.count(); i++) if (await radios.nth(i).isEnabled()) enabled.push(i);
      if (enabled.length > 1) {
        await btn.click(); for (const c of cats) await chips.filter({ hasText: c }).click(); await btn.click();
        await radios.nth(enabled[1]).click(); await p.waitForTimeout(300);
        const b2 = await btn.innerText(); const shown = await sec.innerText();
        console.log('after currency switch:', b2.replace(/\s+/g, ' '));
        const m = shown.match(/Showing (\d+) of (\d+)/); const bn = (b2.match(/· (\d+)/) || [])[1];
        ok(m && m[1] === bn && +m[1] <= +m[2] && +m[1] < cats.length, `pc filter pruned after currency switch: ${m && m[0]} badge ${bn}`);
        ok(await sec.locator('h3, span.truncate').count() > 0, 'pc list not empty after currency switch');
      }
    }
    await p.close();
  }
  console.log(errs.length ? errs.slice(0, 3) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
