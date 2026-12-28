// Forest theme Home mockup (light): draws the theme over the real Home on the test server and saves two screenshots.
// Painted deep forest: misty deep-green firs behind the cards (no cartoon, no animation), a far flock and butterflies by the title, songbirds on a branch in By category,
// and low moss in the emptier bottom corner of each card with a ladybug or a butterfly.
// Needs: npm run test:server (port 5199) and Playwright. First paint the PNGs: node gen-forest.cjs && node gen-deco.cjs
// Run from this folder: node mockup.cjs   -> home.png, home-scrolled.png
const { chromium } = require('playwright');
const scene = `<img src="data:image/png;base64,${require('fs').readFileSync(__dirname + '/forest-bg-light.png').toString('base64')}" style="width:100%;height:100%;object-fit:cover;object-position:top;display:block">`;
const css = `
:root{--blue:#1f5a3c;--link:#1d5638;--highlight:#e3ece6;--avatar:#dde8e0;--avatar-foreground:#1d5638;
 --money-gradient:linear-gradient(130deg,#2f6c4a 0%,#1b4732 48%,#0e2a1d 100%);--money-behind-1:#14382a;--money-behind-2:#0b2419;
 --glow-phone:transparent;--glow-main:transparent;--page:transparent;--chart-2:#4f9a6c;}
#fx-scene{position:fixed;inset:0;z-index:0;pointer-events:none} body,#root{background:#7d9585}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}
`;
const topDeco = `<img src="data:image/png;base64,${require('fs').readFileSync(__dirname + '/forest-deco-top.png').toString('base64')}" style="display:block;width:150px">`;
const cardDeco = `<img src="data:image/png;base64,${require('fs').readFileSync(__dirname + '/forest-deco-card.png').toString('base64')}" style="display:block;width:170px">`;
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
  await p.addScriptTag({ path: __dirname + '/forest-moss.js' });
  await p.evaluate(() => {
    const cards = [...document.querySelectorAll('main *')].filter(e => { if (!e.offsetParent) return false; const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      return parseFloat(cs.borderTopLeftRadius) >= 14 && r.width >= 100 && r.height >= 70 && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && !e.closest('[data-grass]') && !/US Dollar|Ks|Khmer/.test(e.textContent.slice(0, 12)); });
    const usd = [...document.querySelectorAll('main *')].find(e => e.children.length === 0 && /^US Dollar$/.test(e.textContent.trim())); let stack = usd; while (stack && stack.getBoundingClientRect().width < 330) stack = stack.parentElement; while (stack && stack.parentElement && stack.parentElement.getBoundingClientRect().height < 560) stack = stack.parentElement;
    const top = cards.filter(c => !cards.some(o => o !== c && o.contains(c)) && !(stack && stack.contains(c)));
    window.forestGrass(top, false);
  });
  await p.waitForTimeout(400);
  await p.screenshot({ path: __dirname + '/home.png' });
  await p.evaluate(() => window.scrollTo(0, 560)); await p.waitForTimeout(300);
  await p.screenshot({ path: __dirname + '/home-scrolled.png' });
  await b.close();
})();
