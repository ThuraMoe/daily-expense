// Forest theme Home mockup (light): draws the theme over the real Home on the test server and saves two screenshots.
// Painted deep forest: misty deep-green firs behind the cards (no cartoon, no animation), a far flock and butterflies by the title, songbirds on a branch in By category,
// and low moss in the emptier bottom corner of each card with a ladybug or a butterfly.
// Needs: npm run test:server (port 5199) and Playwright. First paint the PNGs: node gen-forest.cjs && node gen-deco.cjs
// Run from this folder: node mockup.cjs   -> home.png, home-scrolled.png
const { chromium } = require('playwright');
const b64=(f)=>require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/comp/'+f).toString('base64');
const texs=['tex-moss.jpg','tex-plants.jpg','tex-fern.jpg'].map(f=>'data:image/jpeg;base64,'+b64(f));
const fern='data:image/jpeg;base64,'+b64('tex-fern-card.jpg');
const scene = `<img src="data:image/png;base64,${require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/comp/deep2.png').toString('base64')}" style="width:100%;height:100%;object-fit:cover;object-position:top;display:block">`;
const css = `
:root{--blue:#1f5a3c;--link:#1d5638;--highlight:#e3ece6;--avatar:#dde8e0;--avatar-foreground:#1d5638;
 --money-gradient:linear-gradient(130deg,rgba(47,108,74,.80),rgba(27,71,50,.86) 48%,rgba(14,42,29,.93));--money-behind-1:#14382a;--money-behind-2:#0b2419;
 --glow-phone:transparent;--glow-main:transparent;--page:transparent;--chart-2:#4f9a6c;}
#fx-scene{position:fixed;inset:0;z-index:0;pointer-events:none} body,#root{background:#7d9585}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}
`;
const topDeco = `<img src="data:image/png;base64,${require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/treeshot' + '/forest-deco-top.png').toString('base64')}" style="display:block;width:150px">`;
const cardDeco = `<img src="data:image/png;base64,${require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/treeshot' + '/forest-deco-card.png').toString('base64')}" style="display:block;width:170px">`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await c.newPage();
  await p.addInitScript(() => { let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v;
    db.expenses.users.test.preferences.limits = { show: true, months: { '2026-12': { usd: { month: { v: 600 } } } } }; } }); }); await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
  await p.addStyleTag({ content: css });
  await p.evaluate((s) => { const m = document.querySelector('main'); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = s; m.prepend(d);
    const h = [...document.querySelectorAll('h2')].find(e => /spending/.test(e.textContent) && e.offsetParent); h.style.color = '#13281b';
    for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e);
      if (/rgb\((27, 43, 255|20, 38, 245|43, 98, 255)\)/.test(cs.color)) e.style.color = '#1d5638';
      if (/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/g, 'rgba(10, 30, 20'); }
  }, scene);

  await p.evaluate((d) => { const h = [...document.querySelectorAll('h2')].find(e => /spending/.test(e.textContent) && e.offsetParent); const m = document.querySelector('main'); const mr = m.getBoundingClientRect(), hr = h.getBoundingClientRect(); const card = [...document.querySelectorAll('main *')].find(e => e.children.length === 0 && /^US Dollar$/.test(e.textContent.trim())).closest('[class*=rounded]'); const ct = card.getBoundingClientRect().top;
    const x = document.createElement('div'); x.style.cssText = `position:absolute;right:8px;top:${ct - mr.top - 118}px;z-index:2;pointer-events:none`; x.innerHTML = d; m.appendChild(x); }, topDeco);
  await p.evaluate(() => { for (const e of document.querySelectorAll('main *')) { const r = e.getBoundingClientRect(); if (r.height > 0 && r.height <= 8 && r.width <= 28 && /rounded-full/.test(String(e.className))) e.style.background = e.getBoundingClientRect().width > 12 ? '#ffffff' : 'rgba(255,255,255,.6)'; } });
  await p.evaluate((d) => { const c = [...document.querySelectorAll('main section')].find(e => /^By category/.test(e.textContent.trim()) && e.offsetParent);
    c.style.position = 'relative'; c.style.overflow = 'hidden'; const x = document.createElement('div'); x.style.cssText = 'position:absolute;right:0;top:6px;pointer-events:none;z-index:2'; x.innerHTML = d; c.appendChild(x); }, cardDeco);
  await p.addScriptTag({ path: '/tmp/claude-0/s/699798406211/scratchpad/plants/plants.js' });
  const plantSrc = Object.fromEntries(['clover','clover2','clover1','clover3'].map(n => [n, 'data:image/png;base64,' + require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/plants/' + n + '.png').toString('base64')]));
  const asp = Object.fromEntries(Object.keys(plantSrc).map(n => { const b = require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/plants/' + n + '.png'); return [n, b.readUInt32BE(20) / b.readUInt32BE(16)]; }));
  const log = await p.evaluate(({ plantSrc, asp, dark }) => {
    const leaf = (re) => [...document.querySelectorAll('main *')].find(e => e.children.length === 0 && re.test(e.textContent.trim()) && e.offsetParent);
    const cardOf = (e, minW) => { for (let q = e; q && q.tagName !== 'MAIN'; q = q.parentElement) { const cs = getComputedStyle(q); if (parseFloat(cs.borderTopLeftRadius) >= 14 && q.getBoundingClientRect().width >= minW && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || (cs.backgroundImage !== 'none' && q.getBoundingClientRect().width >= minW && parseFloat(cs.borderTopLeftRadius) >= 14)) return q; } };
    const J = (name, card, sides, plant, max = .22, min = .15, bleed = 0) => ({ name, card, sides, src: plantSrc[plant], aspect: asp[plant], max, min, bleed });
    return window.forestPlants([
      J('money', (() => { for (let q = leaf(/^US Dollar$/); q && q.tagName !== 'MAIN'; q = q.parentElement) if (parseFloat(getComputedStyle(q).borderTopLeftRadius) >= 20 && q.getBoundingClientRect().width > 280) return q; })(), ['right'], 'clover3', .22, .1),
      J('today tile', cardOf(leaf(/^Today$/), 90), ['right', 'left'], 'clover2', .3, .18),
      J('avg tile', cardOf(leaf(/^Avg \/ day$/), 90), ['right', 'left'], 'clover3', .3, .18),
      J('days tile', cardOf(leaf(/^Days left$/), 90), ['right', 'left'], 'clover1', .3, .18),
      J('by category', cardOf(leaf(/^By category$/), 280), ['right', 'left'], 'clover', .22, .15),
      J('today list', cardOf(leaf(/^Today, 22 Dec$/), 280), ['right', 'left'], 'clover1', .22, .1),
    ], dark);
  }, { plantSrc, asp, dark: false });
  console.log(log.join(' | '));
  await p.waitForTimeout(400);
  await p.screenshot({ path: '/tmp/claude-0/s/699798406211/scratchpad/plants' + '/m4-home.png' });
  // frosted strip behind the page title and its note (only the words, not the whole width)
  await p.evaluate(() => { for (const e of document.querySelectorAll('main *')) { if (e.children.length || !e.textContent.trim()) continue; const r = e.getBoundingClientRect(); if (r.top > 300 || r.top < 60 || !e.offsetParent || e.closest('section,button,a')) continue;
    let inCard = false; for (let q = e.parentElement; q && q.tagName !== 'MAIN'; q = q.parentElement) { const c = getComputedStyle(q); if (parseFloat(c.borderTopLeftRadius) >= 16 && q.getBoundingClientRect().width > 200) { inCard = true; break; } } if (inCard) continue;
    const sp = document.createElement('span'); sp.style.cssText = 'background:rgba(241,245,242,.82);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border-radius:10px;padding:0 8px;margin-left:-8px;box-decoration-break:clone;-webkit-box-decoration-break:clone';
    while (e.firstChild) sp.appendChild(e.firstChild); e.appendChild(sp); }
    // the month picker pill: frosted fill instead of see-through
    for (const e of document.querySelectorAll('main *')) { if (!/December 2026/.test(e.textContent) || e.getBoundingClientRect().top > 80 || e.getBoundingClientRect().width > 220) continue; const cs = getComputedStyle(e); if (parseFloat(cs.borderTopWidth) > 0) { e.style.background = 'rgba(241,245,242,.85)'; e.style.backdropFilter = 'blur(6px)'; } } });
  await p.screenshot({ path: '/tmp/claude-0/s/699798406211/scratchpad/plants/m4-home.png' });
  await p.evaluate(() => window.scrollTo(0, 560)); await p.waitForTimeout(300);
  await p.screenshot({ path: '/tmp/claude-0/s/699798406211/scratchpad/plants' + '/m4-home-scrolled.png' });
  await b.close();
})();
