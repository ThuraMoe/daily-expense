// forest theme Home mockup (dark): draws the theme over the real Home on the test server and saves two screenshots.
// Needs: npm run test:server (port 5199), Playwright, and the Fluent Emoji icon set:
//   npm pack @iconify-json/fluent-emoji-flat && tar xzf iconify-json-fluent-emoji-flat-*.tgz
//   FLUENT_ICONS=$PWD/package/icons.json node .ai-rules/design/themes/forest/mockup-dark.cjs
const { chromium } = require('playwright');
const icons = require(process.env.FLUENT_ICONS || './icons.json');
const ic = (n, x, y, s, extra = '') => { const i = icons.icons[n]; const w = i.width || icons.width || 32, h = i.height || icons.height || 32;
  return `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 ${w} ${h}" ${extra}>${i.body}</svg>`; };
let fs=7;const fr=()=>{fs=(fs*16807)%2147483647;return (fs-1)/2147483646};
let stars='';for(let i=0;i<34;i++)stars+=`<circle cx="${(fr()*390).toFixed(1)}" cy="${(fr()*110).toFixed(1)}" r="${(0.5+fr()*1.1).toFixed(1)}" fill="#fff" opacity="${(0.35+fr()*0.6).toFixed(2)}"/>`;
let flies='';for(let i=0;i<14;i++){const x=292+fr()*98,y=90+fr()*90;flies+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#f7e27a" opacity=".18"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="#fff3a8"/>`}
const scene = `<svg width="100%" height="270" viewBox="0 0 390 270" preserveAspectRatio="xMidYMin slice" style="display:block">
<defs><linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1f24"/><stop offset=".55" stop-color="#0f2a22"/><stop offset="1" stop-color="#0c1411"/></linearGradient>
<linearGradient id="fm1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#163a2a"/><stop offset="1" stop-color="#0f2219"/></linearGradient>
<linearGradient id="fm2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4a33"/><stop offset="1" stop-color="#0f1f17"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1411" stop-opacity="0"/><stop offset="1" stop-color="#0c1411"/></linearGradient>
<radialGradient id="moonglow"><stop offset="0" stop-color="#e9f3d8" stop-opacity=".35"/><stop offset="1" stop-color="#e9f3d8" stop-opacity="0"/></radialGradient></defs>
<rect width="390" height="270" fill="url(#fsky)"/>${stars}
<circle cx="266" cy="36" r="34" fill="url(#moonglow)"/><circle cx="266" cy="36" r="12" fill="#f3f1dc"/><circle cx="271" cy="32" r="10.5" fill="#0c2126"/>
<path d="M0 150 L60 112 L110 140 L170 100 L230 138 L290 104 L350 132 L390 114 V270 H0Z" fill="url(#fm1)"/>
<path d="M0 182 Q70 150 140 172 T280 158 T390 150 V270 H0Z" fill="url(#fm2)"/>
<g style="filter:brightness(.62) saturate(.85)">${ic('evergreen-tree', 262, 118, 34)}${ic('evergreen-tree', 290, 102, 50)}${ic('evergreen-tree', 334, 120, 32)}${ic('deciduous-tree', 350, 100, 44)}${ic('evergreen-tree', 4, 140, 26)}${ic('herb', 240, 142, 22)}</g>
${flies}
<rect y="190" width="390" height="80" fill="url(#fade)"/></svg>`;
const css = `
.dark{--blue:#27a866;--link:#6fd6a0;--highlight:#173a2a;--avatar:#173a2a;--avatar-foreground:#8fe3b5;
 --money-gradient:linear-gradient(130deg,#2f9e68 0%,#147447 48%,#0a4a2e 100%);--money-behind-1:#0b4d30;--money-behind-2:#06311e;
 --page:#0c1411;--panel:#0c1411;--card:#17211c;--border:#26332c;--glow-phone:#0c1411;--glow-main:#0c1411;--chart-5:#27a866;}
#fx-scene{position:absolute;left:0;right:0;top:0;z-index:0;pointer-events:none}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}
`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' });
  const p = await c.newPage();
  await p.addInitScript(() => { let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v;
    db.expenses.users.test.preferences.limits = { show: true, months: { '2026-12': { usd: { month: { v: 600 } } } } }; } }); }); await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
  await p.addStyleTag({ content: css });
  await p.evaluate((s) => { const m = document.querySelector('main'); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = s; m.prepend(d);
    const h = [...document.querySelectorAll('h2')].find(e => /spending/.test(e.textContent) && e.offsetParent); h.style.color = '#e6f4ec';
    for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e);
      if (/rgb\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255|154, 163, 255)\)/.test(cs.color)) e.style.color = '#6fd6a0';
      if (/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255)/.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255)/g, 'rgba(0, 0, 0'); }
    for (const e of document.querySelectorAll('main *')) { if (e.children.length === 0 && /^\s*Left\s*$/.test(e.textContent)) { const box = e.parentElement; for (const k of box.querySelectorAll('*')) k.style.color = '#0f6b40'; } }
  }, scene);
  { const D = require(__dirname + '/forest-deco.js')(ic, true);
    await p.evaluate((D) => {
      const catCard = [...document.querySelectorAll('main section')].find(e => /^By category/.test(e.textContent.trim()) && e.offsetParent);
      if (catCard) { catCard.style.position = 'relative'; catCard.style.overflow = 'hidden'; catCard.style.paddingBottom = (parseFloat(getComputedStyle(catCard).paddingBottom) + 90) + 'px'; catCard.insertAdjacentHTML('beforeend', D.cat + D.top); }
      const tiles = [...document.querySelectorAll('main *')].filter(e => e.offsetParent && /^(Today|Avg \/ day)/.test(e.textContent.trim()) && e.getBoundingClientRect().width < 140 && e.getBoundingClientRect().height > 80);
      tiles.forEach((t, i) => { t.style.position = 'relative'; t.style.overflow = 'hidden'; t.insertAdjacentHTML('beforeend', i ? D.stat1 : D.stat0); });
      console.log('tiles', tiles.length);
    }, D); }
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'forest2-dark-1.png' });
  await p.evaluate(() => window.scrollTo(0, 560)); await p.waitForTimeout(300);
  await p.screenshot({ path: 'forest2-dark-2.png' });
  await b.close();
})();
