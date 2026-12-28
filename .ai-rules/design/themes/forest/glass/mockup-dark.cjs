// Forest theme, glass style (dark): Home mockup over the real app on the test server. Run with N=glass and V (colours as JSON); see themes.md.
// Painted deep forest: misty deep-green firs behind the cards (no cartoon, no animation), a far flock and butterflies by the title, songbirds on a branch in By category,
// and low moss in the emptier bottom corner of each card with a ladybug or a butterfly.
// Needs: npm run test:server (port 5199) and Playwright. First paint the PNGs: node gen-forest.cjs && node gen-deco.cjs
// Run from this folder: node mockup.cjs   -> home.png, home-scrolled.png
const { chromium } = require('playwright');
const b64=(f)=>require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/comp/'+f).toString('base64');
const texs=['tex-moss.jpg','tex-plants.jpg','tex-fern.jpg'].map(f=>'data:image/jpeg;base64,'+b64(f));
const fern='data:image/jpeg;base64,'+b64('tex-fern-card.jpg');
const scene = `<img src="data:image/png;base64,${require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/newbg/bg-dark.png').toString('base64')}" style="width:100%;height:100%;object-fit:cover;object-position:top;display:block">`;
const V = JSON.parse(process.env.V);
const css = `
:root,.dark{--blue:#2e7a52;--link:#9fd6b2;--highlight:#17281e;--avatar:#1c3226;--avatar-foreground:#9ed6b2;
 --money-gradient:${V.money};--money-behind-1:${V.b1};--money-behind-2:${V.b2};
 --glow-phone:transparent;--glow-main:transparent;--page:transparent;--chart-2:#4f9a6c;
 --card:${V.card};--panel:${V.panel};--bar:${V.panel};--soft:${V.panel};--money-shadow:rgba(60,70,40,.14);
 --donut-1:#d48fb3;--donut-2:#8eb69b;--donut-3:#ecc36b;--donut-4:#eb7f78;--ring-over:#ee8a7f;--ring-near:#ecc36b;}
#fx-scene{position:fixed;inset:0;z-index:0;pointer-events:none} body,#root{background:#0a130d}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}
${V.extra||""}
`;
const topDeco = `<img src="data:image/png;base64,${require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/treeshot' + '/forest-deco-top.png').toString('base64')}" style="display:block;width:150px">`;
const cardDeco = `<img src="data:image/png;base64,${require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/treeshot' + '/forest-deco-card.png').toString('base64')}" style="display:block;width:170px">`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' });
  const p = await c.newPage();
  await p.addInitScript(() => { let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v;
    db.expenses.users.test.preferences.limits = { show: true, months: { '2026-12': { usd: { month: { v: 600 } } } } }; } }); }); await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
  await p.addStyleTag({ content: css });
  await p.evaluate((s) => { const m = document.querySelector('main'); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = s; m.prepend(d);
    const h = [...document.querySelectorAll('h2')].find(e => /spending/.test(e.textContent) && e.offsetParent); h.style.color = '#f1f5ef';
    for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e);
      if (/rgb\((27, 43, 255|20, 38, 245|43, 98, 255)\)/.test(cs.color)) e.style.color = '#1d5638';
      if (/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/g, 'rgba(10, 30, 20'); }
  }, scene);

  await p.evaluate(() => { for (const e of document.querySelectorAll('main *')) { const r = e.getBoundingClientRect(); if (r.height > 0 && r.height <= 8 && r.width <= 28 && /rounded-full/.test(String(e.className))) e.style.background = e.getBoundingClientRect().width > 12 ? '#ffffff' : 'rgba(255,255,255,.6)'; } });
  await p.addScriptTag({ path: '/tmp/claude-0/s/699798406211/scratchpad/newbg/sprig2.js' });
  await p.evaluate(() => {
    const leaf = (re) => [...document.querySelectorAll('main *')].find(e => e.children.length === 0 && re.test(e.textContent.trim()) && e.offsetParent);
    const cardOf = (e, minW) => { for (let q = e; q && q.tagName !== 'MAIN'; q = q.parentElement) { const cs = getComputedStyle(q); if (parseFloat(cs.borderTopLeftRadius) >= 14 && q.getBoundingClientRect().width >= minW) return q; } };
    // money card: light now, so its words turn dark green; the Income box becomes a white tile like Left
    const money = cardOf(leaf(/^US Dollar$/), 280);
    // the card's colour sits on an inner layer: the sprigs go into that layer, above its colour and below the words
    const layer = [money, ...money.querySelectorAll('*')].find(e => /gradient/.test(getComputedStyle(e).backgroundImage)) || money;
    window.placeSprays(layer, [['tr', 120, true], ['bl', 90, false], ['br', 70, false]], 11, money);
    window.placeSprays(cardOf(leaf(/^Today$/), 90), [['bl', 62, false], ['br', 62, false]], 23);
    window.placeSprays(cardOf(leaf(/^Avg \/ day$/), 90), [['br', 64, false]], 29);
    window.placeSprays(cardOf(leaf(/^Days left$/), 90), [['br', 58, false]], 37);
    window.placeSprays(cardOf(leaf(/^By category$/), 280), [['tl', 110, false], ['tr', 130, true], ['bl', 100, false], ['br', 100, false]], 51);
  });
  await p.waitForTimeout(400);
  // glass look: see-through frosted cards and buttons with a bright rim; the money card keeps its colour and only gets the rim and shine
  await p.addStyleTag({ content: `
    main .bg-card:not(.fx-money){background:rgba(14,28,20,.56) !important;-webkit-backdrop-filter:blur(14px) saturate(1.25);backdrop-filter:blur(14px) saturate(1.25);
      border:1px solid rgba(255,255,255,.16) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,.16),inset 0 -1px 0 rgba(255,255,255,.04),0 8px 26px rgba(0,0,0,.35) !important;--muted-foreground:#b9c7bd}
    main .bg-card .bg-card:not(.fx-money){background:rgba(255,255,255,.08) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,.12) !important}
    .fx-spray{filter:brightness(.6) saturate(.85)}
    .fx-money{border:1px solid rgba(255,230,170,.3) !important;box-shadow:inset 0 1px 0 rgba(255,235,190,.35),0 10px 28px rgba(0,0,0,.4) !important}
    .fx-money::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(160deg,rgba(255,255,255,.12),rgba(255,255,255,0) 38%)}
    .fx-glass-btn{background:linear-gradient(180deg,#36805a 0%,#24623f 50%,#1e5638 100%) !important;border:1px solid rgba(255,255,255,.22) !important;
      box-shadow:inset 0 1px 0 rgba(255,255,255,.3),inset 0 -2px 5px rgba(0,0,0,.12),0 6px 16px rgba(31,90,60,.28) !important;position:relative;overflow:hidden}
    .fx-glass-btn::before{content:'';position:absolute;left:6%;right:6%;top:1px;height:38%;border-radius:999px;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,0));pointer-events:none}
    .fx-bar-wrap::before{content:'';position:absolute;left:10px;right:10px;bottom:4px;top:var(--bar-top);z-index:-1;background:rgba(13,24,18,.95);-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);border:1px solid rgba(255,255,255,.14);border-radius:30px;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 8px 24px rgba(0,0,0,.4)}
    .fx-glass-bar{background:rgba(240,243,236,.9) !important;-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);border-top:1px solid rgba(255,255,255,.7)}
  ` });
  await p.evaluate(() => {
    const leaf = (re) => [...document.querySelectorAll('*')].find(e => e.children.length === 0 && re.test(e.textContent.trim()) && e.offsetParent);
    let m = leaf(/^US Dollar$/); while (m && !(parseFloat(getComputedStyle(m).borderTopLeftRadius) >= 20 && m.getBoundingClientRect().width > 280)) m = m.parentElement; if (m) m.classList.add('fx-money');
    const lay = m && [m, ...m.querySelectorAll('*')].find(e => /gradient/.test(getComputedStyle(e).backgroundImage)); if (lay && lay !== m) lay.classList.add('fx-money');
    const btn = [...document.querySelectorAll('button, a')].find(e => /^Add expense$/.test(e.textContent.trim()) && e.offsetParent); if (btn) { btn.classList.add('fx-glass-btn');
      for (let q = btn.parentElement; q && q !== document.body; q = q.parentElement) { const cs = getComputedStyle(q); if (cs.position === 'fixed' || cs.position === 'sticky') { q.style.background = 'transparent'; q.style.backgroundImage = 'none'; q.style.boxShadow = 'none'; q.style.borderTop = '0';
        const nav = q.querySelector('nav'); if (nav) { q.classList.add('fx-bar-wrap'); q.style.setProperty('--bar-top', (nav.getBoundingClientRect().top - q.getBoundingClientRect().top - 2) + 'px'); }
        break; } } }
  });
  await p.waitForTimeout(300);
  await p.screenshot({ path: '/tmp/claude-0/s/699798406211/scratchpad/newbg' + '/'+process.env.N+'-dark-home.png' });
  // the month pill keeps a soft cream fill, like the owner's example
  await p.evaluate(() => { for (const e of document.querySelectorAll('main *')) { if (!/December 2026/.test(e.textContent) || e.getBoundingClientRect().top > 80 || e.getBoundingClientRect().width > 220) continue; const cs = getComputedStyle(e); if (parseFloat(cs.borderTopWidth) > 0) { e.style.background = 'rgba(18,32,24,.6)'; e.style.borderColor = 'transparent'; } } });
  await p.screenshot({ path: '/tmp/claude-0/s/699798406211/scratchpad/newbg/'+process.env.N+'-dark-home.png' });
  await p.evaluate(() => window.scrollTo(0, 560)); await p.waitForTimeout(300);
  await p.screenshot({ path: '/tmp/claude-0/s/699798406211/scratchpad/newbg' + '/'+process.env.N+'-dark-home-scrolled.png' });
  await b.close();
})();
