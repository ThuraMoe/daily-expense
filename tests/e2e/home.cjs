const { chromium } = require('playwright');
const S = process.env.S;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, h, tag] of [[390, 844, 'ph'], [1440, 900, 'pc']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1500);
    const main = p.locator('main');
    const vis = (t) => main.getByText(t, { exact: true }).filter({ visible: true }).count();
    const btn = () => p.getByRole('button', { name: /^Period:/ }).filter({ visible: true }).first();
    const pop = () => p.locator('[data-radix-popper-content-wrapper]');

    // this month: unchanged
    ok(await vis('December spending') > 0, tag + ' this month heading');
    if (tag === 'ph') { ok(await vis('Today') > 0, 'ph Today tile'); ok(await vis('Days left') > 0, 'ph Days left tile'); }
    ok(await main.getByRole('heading', { name: /^Today,/ }).filter({ visible: true }).count() === 1, tag + ' today card');
    ok(await main.getByRole('button', { name: 'Back to this month' }).filter({ visible: true }).count() === 0, tag + ' no back link on this month');

    // November
    await btn().click(); await p.waitForTimeout(250);
    await pop().getByRole('button', { name: 'Nov', exact: true }).click(); await p.waitForTimeout(900);
    ok(await vis('November spending') > 0, tag + ' Nov heading');
    ok(await vis('Today') === 0, tag + ' no Today tile in Nov');
    ok(await vis('Days left') === 0, tag + ' no Days left tile in Nov');
    ok(await vis('Spent days') > 0, tag + ' Spent days tile');
    ok(await vis('Biggest day') > 0, tag + ' Biggest day tile');
    ok(await main.getByRole('heading', { name: /^Today,/ }).filter({ visible: true }).count() === 0, tag + ' no today card in Nov');
    ok(await main.getByRole('heading', { name: 'Biggest in Nov 2026' }).filter({ visible: true }).count() === 1, tag + ' biggest card');
    ok(await main.locator('li').filter({ visible: true }).count() >= 5, tag + ' biggest has items');
    await p.screenshot({ path: `${S}/home-${tag}-nov.png`, fullPage: tag === 'ph' });

    // range: last 6 months
    await btn().click(); await p.waitForTimeout(250);
    ok(await pop().getByRole('button', { name: 'Nov', exact: true }).getAttribute('aria-pressed') === 'true', tag + ' Nov highlighted in picker');
    await pop().getByRole('tab', { name: 'Range' }).click();
    await pop().getByRole('button', { name: 'Last 6 months' }).click(); await p.waitForTimeout(900);
    ok(await vis('Jul – Dec 2026 spending') > 0, tag + ' range heading');
    ok(await vis('Avg / month') > 0, tag + ' Avg month tile');
    ok(await vis('Saved') > 0, tag + ' Saved tile');
    ok(await vis('Monthly spending') > 0, tag + ' monthly chart');
    ok(await main.getByRole('heading', { name: 'Biggest in Jul – Dec 2026' }).filter({ visible: true }).count() === 1, tag + ' range biggest');
    ok((await btn().innerText()).includes(tag === 'ph' ? 'Jul – Dec ’26' : 'Jul – Dec 2026'), tag + ' button shows range');
    await p.screenshot({ path: `${S}/home-${tag}-range.png`, fullPage: tag === 'ph' });

    // custom range in picker: Oct..Nov via taps
    await btn().click(); await p.waitForTimeout(250);
    ok(await pop().getByRole('tab', { name: 'Range' }).getAttribute('aria-selected') === 'true', tag + ' picker opens on Range for a range');
    await pop().getByRole('button', { name: 'Oct', exact: true }).click();
    await pop().getByRole('button', { name: 'Nov', exact: true }).click();
    await pop().getByRole('button', { name: 'Show these 2 months' }).click(); await p.waitForTimeout(800);
    ok(await vis('Oct – Nov 2026 spending') > 0, tag + ' custom range');

    // All link goes to History range
    await main.getByRole('link', { name: 'All' }).filter({ visible: true }).first().click(); await p.waitForTimeout(900);
    ok(p.url().includes('mode=range') && p.url().includes('start=2026-10-01') && p.url().includes('end=2026-11-30'), tag + ' All -> history range ' + p.url());

    // back to this month
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(1000);
    await btn().click(); await p.waitForTimeout(250);
    await pop().getByRole('button', { name: 'Oct', exact: true }).click(); await p.waitForTimeout(700);
    await main.getByRole('button', { name: 'Back to this month' }).filter({ visible: true }).click(); await p.waitForTimeout(700);
    ok(await vis('December spending') > 0, tag + ' back to this month');

    // Compare month link -> Home Nov
    await p.goto('http://localhost:5199/compare'); await p.waitForTimeout(1200);
    await main.getByRole('link', { name: /^Nov/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(1200);
    ok(new URL(p.url()).pathname === '/' && !p.url().includes('month='), tag + ' compare link lands on home, url cleaned ' + p.url());
    ok(await vis('November spending') > 0, tag + ' compare link opens Nov');

    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= w, tag + ' no overflow');
    await p.close();
  }
  console.log(errs.length ? errs.slice(0, 5) : 'no errors');
  console.log(`${pass} passed, ${fail} failed`); await b.close();
})();
