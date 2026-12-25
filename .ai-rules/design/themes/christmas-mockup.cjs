// Christmas theme mockup: draws the theme over the real Home on the test server and saves xmas2-1.png / xmas2-2.png.
// Needs: npm run test:server (port 5199), Playwright, and the Fluent Emoji icon set:
//   npm pack @iconify-json/fluent-emoji-flat && tar xzf iconify-json-fluent-emoji-flat-*.tgz
//   FLUENT_ICONS=$PWD/package/icons.json node .ai-rules/design/themes/christmas-mockup.cjs
const { chromium } = require('playwright');
const icons = require(process.env.FLUENT_ICONS || './icons.json');
const ic = (n, x, y, s, extra = '') => { const i = icons.icons[n]; const w = i.width || icons.width || 32, h = i.height || icons.height || 32;
  return `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 ${w} ${h}" ${extra}>${i.body}</svg>`; };
const flake=(x,y,r,o)=>`<g transform="translate(${x} ${y})" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity="${o}">${[0,60,120].map(a=>`<line x1="0" y1="-${r}" x2="0" y2="${r}" transform="rotate(${a})"/>`).join('')}</g>`;
let sd=5;const rnd=()=>{sd=(sd*16807)%2147483647;return (sd-1)/2147483646};
let snowDots='';for(let i=0;i<46;i++)snowDots+=`<circle cx="${(rnd()*390).toFixed(1)}" cy="${(rnd()*200).toFixed(1)}" r="${(0.8+rnd()*1.8).toFixed(1)}" fill="#fff" opacity="${(0.45+rnd()*0.5).toFixed(2)}"/>`;
let flakes='';for(let i=0;i<9;i++)flakes+=flake((rnd()*390).toFixed(0),(rnd()*150).toFixed(0),(3+rnd()*3).toFixed(1),(0.5+rnd()*0.4).toFixed(2));
const scene = `<svg width="100%" height="280" viewBox="0 0 390 280" preserveAspectRatio="xMidYMin slice" style="display:block">
<defs><linearGradient id="csky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b3242"/><stop offset=".5" stop-color="#145a63"/><stop offset=".72" stop-color="#3f8f8a"/><stop offset="1" stop-color="#f6f3f2"/></linearGradient>
<linearGradient id="cfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f3f2" stop-opacity="0"/><stop offset="1" stop-color="#f6f3f2"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs>
<rect width="390" height="280" fill="url(#csky)"/>

${snowDots}${flakes}
<path d="M0 168 Q60 150 120 160 T250 150 T390 140 V280 H0Z" fill="#e8f2f3"/>
<path d="M0 182 Q90 166 180 178 T390 168 V280 H0Z" fill="#ffffff"/>
${ic('evergreen-tree', 8, 128, 30)}${ic('evergreen-tree', 30, 138, 22)}
<circle cx="300" cy="128" r="60" fill="url(#glow)"/>
${ic('house-with-garden', 246, 112, 50)}${ic('christmas-tree', 296, 66, 82)}${ic('wrapped-gift', 360, 136, 24)}${ic('snowman', 222, 138, 24)}
<rect y="200" width="390" height="80" fill="url(#cfade)"/></svg>`;
const css = `
:root{--blue:#c8102e;--link:#b80f2a;--highlight:#fdeaec;--avatar:#ffffff;--avatar-foreground:#c8102e;
 --money-gradient:linear-gradient(130deg,#e8434f 0%,#c8102e 48%,#7d0a1c 100%);--money-behind-1:#8e0c20;--money-behind-2:#5c0714;
 --glow-phone:#f6f3f2;--glow-main:#f6f3f2;--chart-4:#1f7a4d;}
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
    const h = [...document.querySelectorAll('h2')].find(e => /spending/.test(e.textContent) && e.offsetParent); h.style.color = '#ffffff'; h.style.textShadow = '0 2px 8px rgba(0,30,40,.45)'; for (const bt of document.querySelectorAll('button')) { if (/December 2026/.test(bt.textContent) && bt.getBoundingClientRect().top < 80) { bt.style.background = '#ffffff'; bt.style.borderColor = 'transparent'; bt.style.boxShadow = '0 2px 10px rgba(0,30,40,.25)'; } }
    const sub = h.nextElementSibling; if (sub) { sub.style.color = '#d8ece9'; }
    for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e);
      if (/rgb\((27, 43, 255|20, 38, 245|43, 98, 255)\)/.test(cs.color)) e.style.color = '#b80f2a';
      if (/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/g, 'rgba(125, 10, 28'); }
  }, scene);
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'xmas2-1.png' });
  await p.evaluate(() => window.scrollTo(0, 560)); await p.waitForTimeout(300);
  await p.screenshot({ path: 'xmas2-2.png' });
  await b.close();
})();
