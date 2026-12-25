// Home "Top titles" row, the category page (/spending/:category) and the title page.
const { chromium } = require('playwright');
const path = require('path');
const S = path.join(__dirname, 'screenshots'); require('fs').mkdirSync(S, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:5199';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
// "Fri, 20 Nov" style date heading for a YYYY-MM-DD key.
const formatHead = (k) => { const d = new Date(k + 'T00:00:00'); return `${d.getDate()} ${d.toLocaleString('en-US', { month: 'short' })}`; };
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Expected data from the fake database: per category (counted $ expenses in a month), its titles.
const expected = (db, month) => {
  const de = db.expenses.users.test['daily-expenses'];
  const cats = {};
  for (const [date, day] of Object.entries(de)) {
    if (!date.startsWith(month)) continue;
    for (const [id, e] of Object.entries(day)) {
      if (e.active === false) continue;
      const cur = e.currency === '$' || e.currency === 'USD' ? 'USD' : 'x';
      if (cur !== 'USD') continue;
      const cat = e.category || 'Others';
      const key = ((e.name || '').trim().replace(/\s+/g, ' ') || cat).toLowerCase();
      const c = (cats[cat] ??= { cat, total: 0, count: 0, titles: {} });
      c.total += Number(e.amount); c.count++;
      const t = (c.titles[key] ??= { key, total: 0, count: 0, spell: {} });
      t.total += Number(e.amount); t.count++;
      const sp = (e.name || '').trim().replace(/\s+/g, ' ') || cat;
      const s = (t.spell[sp] ??= { n: 0, last: '' }); s.n++; if (`${date}/${id}` > s.last) s.last = `${date}/${id}`;
    }
  }
  return Object.values(cats).map((c) => {
    const titles = Object.values(c.titles).map((t) => ({ ...t, name: Object.entries(t.spell).sort((a, b) => b[1].n - a[1].n || (a[1].last < b[1].last ? 1 : -1))[0][0] }))
      .sort((a, b) => b.total - a.total || b.count - a.count);
    return { ...c, titles };
  }).sort((a, b) => b.total - a.total);
};

(async () => {
  const b = await chromium.launch(); const errs = [];
  const sizes = [[360, 780, 'ph360', false], [390, 844, 'ph390', false], [390, 844, 'ph390d', true], [1440, 900, 'pc', false], [1440, 900, 'pcd', true]];
  for (const [w, h, tag, dark] of sizes) {
    const phone = w < 768;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: phone, isMobile: phone, colorScheme: dark ? 'dark' : 'light' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(`${tag}: ${e.message}`)); p.on('console', m => m.type() === 'error' && errs.push(`${tag}: ${m.text()}`));
    await p.addInitScript(d => localStorage.setItem('theme', d ? 'dark' : 'light'), dark);
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
    await p.goto(BASE + '/'); await p.waitForTimeout(1500);

    const db = await p.evaluate(() => window.__DB);
    const exp = expected(db, '2026-12');
    const sec = p.locator('section[aria-label="Top titles"]').filter({ visible: true });
    ok(await sec.count() === 1, `${tag} one Top titles section`);
    const cards = sec.locator('a[data-top-title]');
    const n = await cards.count();
    ok(n === exp.length, `${tag} cards ${n} = categories ${exp.length}`);
    const cardData = await cards.evaluateAll(as => as.map(a => ({ cat: a.dataset.topTitle, text: a.innerText })));
    ok(cardData.every((c, i) => c.cat === exp[i]?.cat), `${tag} order: ${cardData.map(c => c.cat).join(',')} vs ${exp.map(c => c.cat).join(',')}`);
    let valuesOk = true;
    cardData.forEach((c, i) => {
      const e = exp[i]; if (!e) return; const t = e.titles[0];
      const want = [t.name, money(t.total), `${t.count}× · ${Math.round(t.total / e.total * 100)}% of category`];
      if (!want.every(x => c.text.includes(x))) { valuesOk = false; console.log(tag, 'card', c.text.replace(/\n/g, ' | '), 'want', want.join(' | ')); }
    });
    ok(valuesOk, `${tag} card title, amount, times and %`);
    // Case/space grouping (seed, November): Dining Out "Lunch near office" in three spellings is one title.
    const expNov = expected(db, '2026-11');
    const dining = expNov.find(c => c.cat === 'Dining Out');
    const lunch = dining?.titles.find(t => t.key === 'lunch near office');
    ok(lunch && lunch.count === 4 && lunch.name === 'Lunch near office', `${tag} seed has 4 lunch spellings grouped`);
    // Text fits in the cards (nothing cut off on the "times" line).
    const clipped = await cards.evaluateAll(as => as.filter(a => { const s = a.lastElementChild; return s.scrollWidth > s.clientWidth + 1; }).length);
    ok(clipped === 0, `${tag} times line not cut (${clipped})`);
    // Page itself never scrolls sideways.
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag} page no sideways scroll`);

    // › button scrolls the strip; ‹ appears.
    await sec.scrollIntoViewIfNeeded();
    const strip = sec.locator('div.overflow-x-auto');
    const more = sec.getByRole('button', { name: 'More titles' });
    ok(await more.count() === 1, `${tag} › shown at start`);
    ok(await sec.getByRole('button', { name: 'Previous titles' }).count() === 0, `${tag} no ‹ at start`);
    if (tag === 'ph390' || tag === 'pc' || tag === 'ph390d' || tag === 'pcd') await sec.screenshot({ path: `${S}/titles-${tag}-row.png` });
    await more.click(); await p.waitForTimeout(700);
    const sl = await strip.evaluate(el => el.scrollLeft);
    ok(sl > 50, `${tag} › scrolled (${sl})`);
    ok(await sec.getByRole('button', { name: 'Previous titles' }).count() === 1, `${tag} ‹ after scrolling`);
    await sec.getByRole('button', { name: 'Previous titles' }).click(); await p.waitForTimeout(700);
    ok(await strip.evaluate(el => el.scrollLeft) < 5, `${tag} ‹ back to start`);

    // Phone: a swipe on the row scrolls it and does not change the month.
    if (phone) {
      const cdp = await ctx.newCDPSession(p);
      const bx = await strip.boundingBox();
      const x0 = bx.x + bx.width * 0.7, y0 = bx.y + bx.height / 2;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - 18 * i, y: y0 }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await p.waitForTimeout(900);
      const h2 = (await p.locator('main h2').filter({ visible: true }).first().innerText()).trim();
      ok(h2 === 'December spending', `${tag} swipe on row keeps month (${h2})`);
      ok(new URL(p.url()).pathname === '/', `${tag} swipe did not open a page`);
      ok(await strip.evaluate(el => el.scrollLeft) > 30, `${tag} swipe scrolled the row`);
      await strip.evaluate(el => { el.style.scrollBehavior = 'auto'; el.scrollLeft = 0; el.style.scrollBehavior = ''; });
    }

    // Legend row opens the category page; the "Others" slice is not a link.
    const legend = p.locator('main section').filter({ has: p.getByRole('heading', { name: 'By category' }) }).filter({ visible: true }).first();
    const legendLinks = legend.locator('a');
    ok(await legendLinks.count() >= 1, `${tag} legend rows are links`);
    ok(await legend.locator('a', { hasText: /^Others/ }).count() === 0, `${tag} Others slice not a link`);
    const firstLegend = (await legendLinks.first().innerText()).split('\n')[0].trim();
    await legendLinks.first().click(); await p.waitForTimeout(900);
    ok(decodeURIComponent(new URL(p.url()).pathname) === `/spending/${firstLegend}`, `${tag} legend opens ${firstLegend}: ${p.url()}`);
    ok((await p.locator('main h1').first().innerText()).trim() === firstLegend, `${tag} category heading`);
    await p.getByRole('button', { name: 'Back' }).filter({ visible: true }).first().click(); await p.waitForTimeout(900);
    ok(new URL(p.url()).pathname === '/', `${tag} back to Home`);

    // November on Home: its Top titles, then the Dining Out card.
    await p.goto(BASE + '/?month=2026-11'); await p.waitForTimeout(1500);
    const novCards = await sec.locator('a[data-top-title]').evaluateAll(as => as.map(a => a.dataset.topTitle));
    ok(novCards.join() === expNov.map(c => c.cat).join(), `${tag} November cards ${novCards.join()}`);
    const lunchCard = await sec.locator('a[data-top-title="Dining Out"]').innerText();
    ok(dining.titles[0].key !== 'lunch near office' || (lunchCard.includes('Lunch near office') && lunchCard.includes(`${lunch.count}× · ${Math.round(lunch.total / dining.total * 100)}% of category`)), `${tag} grouped title on card: ${lunchCard.replace(/\n/g, ' | ')}`);
    await sec.locator('a[data-top-title="Dining Out"]').click(); await p.waitForTimeout(900);
    const u = new URL(p.url());
    ok(u.pathname === '/spending/Dining%20Out' && u.searchParams.get('from') === '2026-11' && u.searchParams.get('to') === '2026-11' && u.searchParams.get('cur') === 'USD', `${tag} card link ${p.url()}`);
    ok((await p.locator('main h1').first().innerText()).trim() === 'Dining Out', `${tag} Dining Out heading`);
    const total = (await p.locator('[data-total]').innerText()).trim();
    ok(total === money(dining.total), `${tag} total ${total} vs ${money(dining.total)}`);
    const summary = (await p.locator('[data-summary]').innerText()).trim();
    const wantSum = `${dining.count} ${dining.count === 1 ? 'time' : 'times'} · ${dining.titles.length} ${dining.titles.length === 1 ? 'title' : 'titles'}`;
    ok(summary === wantSum, `${tag} summary "${summary}" vs "${wantSum}"`);
    ok(await p.getByRole('tab', { name: 'By title' }).getAttribute('aria-selected') === 'true', `${tag} By title selected`);
    const rows = p.locator('[data-title-row]');
    ok(await rows.count() === dining.titles.length, `${tag} title rows ${await rows.count()}`);
    const rowTexts = await rows.allInnerTexts();
    let rowsOk = true;
    dining.titles.forEach((t, i) => {
      const r = rowTexts[i] || '';
      const want = [t.name, money(t.total), `${t.count} ${t.count === 1 ? 'time' : 'times'}`, `${Math.round(t.total / dining.total * 100)}%`];
      if (!want.every(x => r.includes(x))) { rowsOk = false; console.log(tag, 'row', r.replace(/\n/g, ' | '), 'want', want.join(' | ')); }
    });
    ok(rowsOk, `${tag} title rows values and order`);
    // Bar width matches the share.
    const barPct = await rows.first().evaluate(el => { const bar = el.querySelector('span.block'); return bar.getBoundingClientRect().width / bar.parentElement.getBoundingClientRect().width * 100; });
    ok(Math.abs(barPct - dining.titles[0].total / dining.total * 100) < 2, `${tag} bar width ${barPct.toFixed(1)}%`);
    if (phone) {
      ok(await p.locator('[data-bottom-bar]').getByRole('button', { name: /Add expense/ }).count() === 0, `${tag} no Add expense on category page`);
      ok(await p.locator('[data-bottom-bar] a', { hasText: 'Home' }).getAttribute('aria-current') === 'page' || (await p.locator('[data-bottom-bar] a', { hasText: 'Home' }).getAttribute('class')).includes('text-link'), `${tag} Home tab active`);
    } else {
      ok(await p.getByRole('button', { name: 'Add expense' }).filter({ visible: true }).count() === 0, `${tag} no Add expense on PC`);
    }
    if (tag !== 'ph360') await p.screenshot({ path: `${S}/titles-${tag}-category.png`, fullPage: phone });

    // All tab: every Dining Out expense in November (counted or not), newest first, not counted faded.
    await p.getByRole('tab', { name: 'All' }).click(); await p.waitForTimeout(300);
    const allDining = Object.entries(db.expenses.users.test['daily-expenses']).filter(([d]) => d.startsWith('2026-11'))
      .flatMap(([d, day]) => Object.values(day).filter(e => e.category === 'Dining Out' && (e.currency === '$' || e.currency === 'USD')).map(e => ({ ...e, d })));
    const allRows = p.locator('main section button[aria-label^="Edit "]');
    ok(await allRows.count() === allDining.length, `${tag} All rows ${await allRows.count()} vs ${allDining.length}`);
    const heads = await p.locator('main section h3').allInnerTexts();
    ok(heads.length === new Set(allDining.map(e => e.d)).size, `${tag} date headings ${heads.length}`);
    ok(heads[0].includes(formatHead(allDining.map(e => e.d).sort().pop())), `${tag} newest date first: ${heads[0]}`);
    const offCount = allDining.filter(e => e.active === false).length;
    ok(await p.locator('main section button.opacity-45').count() === offCount, `${tag} not counted rows faded (${offCount})`);
    ok((await p.locator('[data-total]').innerText()).trim() === money(dining.total), `${tag} All keeps total`);
    await allRows.first().click(); await p.waitForTimeout(600);
    ok(await p.getByRole('button', { name: /^Save/ }).filter({ visible: true }).count() >= 1, `${tag} edit panel opens from All`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    await p.getByRole('tab', { name: 'By title' }).click(); await p.waitForTimeout(300);

    // Month nav: previous month, then back (swipe on phone), then the months after.
    await p.getByRole('button', { name: 'Previous month' }).click(); await p.waitForTimeout(700);
    ok((await p.locator('[data-period-label]').innerText()).trim() === 'October 2026', `${tag} ‹ to October`);
    ok(new URL(p.url()).searchParams.get('from') === '2026-10', `${tag} URL from=2026-10`);
    const expOct = expected(db, '2026-10').find(c => c.cat === 'Dining Out');
    const octText = await p.locator('main').innerText();
    ok(expOct ? octText.includes(money(expOct.total)) : octText.includes('No Dining Out spending in October.'), `${tag} October total`);
    if (phone) {
      // Swipe the bar left: next month.
      const cdp = await ctx.newCDPSession(p);
      const bx = await p.locator('[data-period-label]').boundingBox();
      const x0 = bx.x + bx.width / 2, y0 = bx.y + bx.height / 2;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - 15 * i, y: y0 }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await p.waitForTimeout(800);
    } else {
      await p.getByRole('button', { name: 'Next month' }).click(); await p.waitForTimeout(700);
    }
    ok((await p.locator('[data-period-label]').innerText()).trim() === 'November 2026', `${tag} back to November`);
    await p.getByRole('button', { name: 'Next month' }).click(); await p.waitForTimeout(700);
    const expDec = exp.find(c => c.cat === 'Dining Out');
    const decText = await p.locator('main').innerText();
    // No $ spending there: the page falls back to the currency the category has (here ៛).
    const anyDec = Object.entries(db.expenses.users.test['daily-expenses']).some(([d, day]) => d.startsWith('2026-12') && Object.values(day).some(e => e.category === 'Dining Out'));
    ok(expDec ? decText.includes(money(expDec.total)) : anyDec ? !decText.includes('No Dining Out') && /Total spent/.test(decText) : decText.includes('No Dining Out spending in December.'), `${tag} December`);
    await p.getByRole('button', { name: 'Next month' }).click(); await p.waitForTimeout(700);
    ok((await p.locator('main').innerText()).includes('No Dining Out spending in January 2027.'), `${tag} empty January`);
    await p.getByRole('button', { name: 'Previous month' }).click(); await p.waitForTimeout(500);
    await p.getByRole('button', { name: 'Previous month' }).click(); await p.waitForTimeout(700);
    ok((await p.locator('[data-period-label]').innerText()).trim() === 'November 2026', `${tag} November again`);

    // Title page.
    await rows.filter({ hasText: 'Lunch near office' }).click(); await p.waitForTimeout(900);
    const tu = new URL(p.url());
    ok(tu.pathname === '/spending/Dining%20Out/title' && tu.searchParams.get('name') === 'Lunch near office', `${tag} title URL ${p.url()}`);
    ok((await p.locator('main h1').first().innerText()).trim() === 'Lunch near office', `${tag} title heading`);
    ok((await p.locator('main').innerText()).includes('Dining Out'), `${tag} category under title`);
    ok((await p.locator('[data-total]').innerText()).trim() === money(lunch.total), `${tag} title total`);
    const ts = (await p.locator('[data-summary]').innerText()).trim();
    ok(ts === `${lunch.count} times · avg ${money(lunch.total / lunch.count)}`, `${tag} title summary "${ts}"`);
    const tRows = p.locator('main section button[aria-label^="Edit "]');
    ok(await tRows.count() === 4, `${tag} 4 lunch rows`);
    ok((await p.locator('main').innerText()).includes('with team'), `${tag} note shown`);
    if (tag !== 'ph360') await p.screenshot({ path: `${S}/titles-${tag}-title.png`, fullPage: phone });

    // Masked amounts on the title page, the category page and Home's row.
    await p.getByRole('button', { name: /hide amounts/i }).filter({ visible: true }).first().click(); await p.waitForTimeout(300);
    const leaks = () => p.evaluate(() => {
      const out = []; const walk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); let x;
      while ((x = walk.nextNode())) { const el = x.parentElement; if (!el || !el.offsetParent) continue; if (/[$៛]\s?\d|Ks\s?\d|\d\s?Ks/.test(x.textContent)) out.push(x.textContent.trim()); }
      return out;
    });
    let l = await leaks(); ok(l.length === 0, `${tag} title page masked: ${l.slice(0, 3).join(' | ')}`);

    // Edit a row: rename it, the list updates live; renaming all shows the empty message.
    await tRows.first().click(); await p.waitForTimeout(600);
    const nameBox = p.getByLabel('Name', { exact: false }).filter({ visible: true }).first();
    await nameBox.fill('Dinner out');
    await p.getByRole('button', { name: /^Save/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(900);
    ok(await tRows.count() === 3, `${tag} renamed row leaves the list (${await tRows.count()})`);
    await p.getByRole('button', { name: /show amounts/i }).filter({ visible: true }).first().click(); await p.waitForTimeout(200);

    await p.getByRole('button', { name: 'Back' }).filter({ visible: true }).first().click(); await p.waitForTimeout(900);
    ok(decodeURIComponent(new URL(p.url()).pathname) === '/spending/Dining Out', `${tag} back to category`);
    ok(await p.locator('[data-title-row="dinner out"]').count() === 1, `${tag} renamed title shows live on category page`);
    await p.getByRole('button', { name: /hide amounts/i }).filter({ visible: true }).first().click(); await p.waitForTimeout(300);
    l = await leaks(); ok(l.length === 0, `${tag} category page masked: ${l.slice(0, 3).join(' | ')}`);
    await p.getByRole('button', { name: 'Back' }).filter({ visible: true }).first().click(); await p.waitForTimeout(900);
    ok(new URL(p.url()).pathname === '/', `${tag} back to Home again`);
    await sec.scrollIntoViewIfNeeded();
    const rowLeaks = await sec.evaluate(el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let x; while ((x = w.nextNode())) if (/[$៛]\s?\d/.test(x.textContent)) return true; return false; });
    ok(!rowLeaks, `${tag} Top titles masked`);
    ok(await sec.locator('[aria-label="hidden amount"]').count() === n, `${tag} Top titles show stars on every card`);
    await p.getByRole('button', { name: /show amounts/i }).filter({ visible: true }).first().click(); await p.waitForTimeout(200);

    // Direct open of a title page with no history: Back goes Home; renamed-away title shows the message.
    await p.goto(BASE + '/spending/Dining%20Out/title?name=No%20such%20thing&from=2026-11&to=2026-11&cur=USD'); await p.waitForTimeout(1200);
    ok((await p.locator('main').innerText()).includes('Nothing left under this title.'), `${tag} nothing left message`);
    await p.getByRole('button', { name: 'Back' }).filter({ visible: true }).first().click(); await p.waitForTimeout(900);
    ok(new URL(p.url()).pathname === '/', `${tag} back with no history goes Home`);

    // A range: label and ‹ goes to the month before it.
    await p.goto(BASE + '/spending/Dining%20Out?from=2026-10&to=2026-12&cur=USD'); await p.waitForTimeout(1200);
    ok((await p.locator('[data-period-label]').innerText()).trim() === 'Oct – Dec 2026', `${tag} range label`);
    await p.getByRole('button', { name: 'Previous month' }).click(); await p.waitForTimeout(700);
    ok((await p.locator('[data-period-label]').innerText()).trim() === 'September 2026', `${tag} ‹ from range to September`);

    await ctx.close();
  }
  await b.close();
  console.log(errs.length ? errs.join('\n') : 'no errors');
  console.log(`${pass} passed, ${fail} failed`);
})();
