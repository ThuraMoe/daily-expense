// forest theme Home mockup (light): draws the theme over the real Home on the test server and saves two screenshots.
// Needs: npm run test:server (port 5199), Playwright, and the Fluent Emoji icon set:
//   npm pack @iconify-json/fluent-emoji-flat && tar xzf iconify-json-fluent-emoji-flat-*.tgz
//   FLUENT_ICONS=$PWD/package/icons.json node .ai-rules/design/themes/forest/mockup.cjs
const { chromium } = require('playwright');
const icons = require(process.env.FLUENT_ICONS || './icons.json');
const ic = (n, x, y, s, extra = '') => { const i = icons.icons[n]; const w = i.width || icons.width || 32, h = i.height || icons.height || 32;
  return `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 ${w} ${h}" ${extra}>${i.body}</svg>`; };
const scene = `<svg width="100%" height="270" viewBox="0 0 390 270" preserveAspectRatio="xMidYMin slice" style="display:block">
<defs><linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdeedb"/><stop offset=".55" stop-color="#e6f6ec"/><stop offset="1" stop-color="#f1f7f3"/></linearGradient>
<linearGradient id="fm1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9dcbf"/><stop offset="1" stop-color="#d7efe0"/></linearGradient>
<linearGradient id="fm2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc59c"/><stop offset="1" stop-color="#cfeadb"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f7f3" stop-opacity="0"/><stop offset="1" stop-color="#f1f7f3"/></linearGradient></defs>
<rect width="390" height="270" fill="url(#fsky)"/>
<circle cx="266" cy="34" r="26" fill="#fff6c9" opacity=".6"/><circle cx="266" cy="34" r="13" fill="#ffe08a"/>
<path d="M0 150 L60 112 L110 140 L170 100 L230 138 L290 104 L350 132 L390 114 V270 H0Z" fill="url(#fm1)"/>
<path d="M0 182 Q70 150 140 172 T280 158 T390 150 V270 H0Z" fill="url(#fm2)"/>
${ic('evergreen-tree', 262, 118, 34)}${ic('evergreen-tree', 290, 102, 50)}${ic('evergreen-tree', 334, 120, 32)}${ic('deciduous-tree', 350, 100, 44)}${ic('evergreen-tree', 4, 140, 26)}
<path d="M206 66q5-4 10 0q5-4 10 0" stroke="#3f6b55" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M226 54q4-3 7 0q4-3 7 0" stroke="#3f6b55" stroke-width="1.5" fill="none" stroke-linecap="round"/>
${ic('leaf-fluttering-in-wind', 326, 62, 40, 'transform="rotate(-10 346 82)"')}${ic('butterfly', 296, 70, 24)}${ic('herb', 240, 142, 22)}
<rect y="190" width="390" height="80" fill="url(#fade)"/></svg>`;
const css = `
:root{--blue:#138a52;--link:#11804b;--highlight:#e2f5ea;--avatar:#d6f0e1;--avatar-foreground:#11804b;
 --money-gradient:linear-gradient(130deg,#3fb57a 0%,#16834f 48%,#0c5a37 100%);--money-behind-1:#0d5c38;--money-behind-2:#083d26;
 --glow-phone:#f1f7f3;--glow-main:#f1f7f3;--chart-2:#138a52;}
#fx-scene{position:absolute;left:0;right:0;top:0;z-index:0;pointer-events:none}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}
`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await c.newPage();
  await p.addInitScript(() => { let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v;
    db.expenses.users.test.preferences.limits = { show: true, months: { '2026-12': { usd: { month: { v: 600 } } } } }; } }); }); await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
  await p.addStyleTag({ content: css });
  await p.evaluate((s) => { const m = document.querySelector('main'); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = s; m.prepend(d);
    const h = [...document.querySelectorAll('h2')].find(e => /spending/.test(e.textContent) && e.offsetParent); h.style.color = '#0f3d28';
    for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e);
      if (/rgb\((27, 43, 255|20, 38, 245|43, 98, 255)\)/.test(cs.color)) e.style.color = '#11804b';
      if (/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/g, 'rgba(12, 90, 55'); }
  }, scene);
  { const D = require(__dirname + '/forest-deco.js')(ic, false);
    await p.evaluate((D) => {
      const catCard = [...document.querySelectorAll('main section')].find(e => /^By category/.test(e.textContent.trim()) && e.offsetParent);
      if (catCard) { catCard.style.position = 'relative'; catCard.style.overflow = 'hidden'; catCard.style.paddingBottom = (parseFloat(getComputedStyle(catCard).paddingBottom) + 90) + 'px'; catCard.insertAdjacentHTML('beforeend', D.cat + D.top); }
      const tiles = [...document.querySelectorAll('main *')].filter(e => e.offsetParent && /^(Today|Avg \/ day)/.test(e.textContent.trim()) && e.getBoundingClientRect().width < 140 && e.getBoundingClientRect().height > 80);
      tiles.forEach((t, i) => { t.style.position = 'relative'; t.style.overflow = 'hidden'; t.insertAdjacentHTML('beforeend', i ? D.stat1 : D.stat0); });
      console.log('tiles', tiles.length);
    }, D); }
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'forest2-1.png' });
  await p.evaluate(() => window.scrollTo(0, 560)); await p.waitForTimeout(300);
  await p.screenshot({ path: 'forest2-2.png' });
  await b.close();
})();
