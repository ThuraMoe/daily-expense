// Christmas theme mockup: draws the theme over the real Home on the test server and saves xmas3-1.png / xmas3-2.png.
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
const cloud=(x,y,k,o)=>`<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity="${o}"><ellipse cx="0" cy="10" rx="34" ry="12"/><circle cx="-12" cy="2" r="14"/><circle cx="8" cy="-4" r="18"/><circle cx="26" cy="6" r="11"/></g>`;
let sd2=9;const rn=()=>{sd2=(sd2*16807)%2147483647;return (sd2-1)/2147483646};
let flk='';for(let i=0;i<10;i++){const x=(rn()*390).toFixed(0),y=(rn()*170).toFixed(0),r=(3+rn()*3).toFixed(1);flk+=`<g transform="translate(${x} ${y})" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".95">${[0,60,120].map(a=>`<line x1="0" y1="-${r}" x2="0" y2="${r}" transform="rotate(${a})"/>`).join('')}</g>`}
let dots='';for(let i=0;i<40;i++)dots+=`<circle cx="${(rn()*390).toFixed(1)}" cy="${(rn()*230).toFixed(1)}" r="${(0.8+rn()*1.6).toFixed(1)}" fill="#fff" opacity="${(0.6+rn()*0.4).toFixed(2)}"/>`;
const scene = `<svg width="100%" height="290" viewBox="0 0 390 290" preserveAspectRatio="xMidYMin slice" style="display:block">
<defs><linearGradient id="isky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd4f2"/><stop offset=".55" stop-color="#cfeaf8"/><stop offset="1" stop-color="#f3f7fb"/></linearGradient>
<linearGradient id="ifade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f7fb" stop-opacity="0"/><stop offset="1" stop-color="#f3f7fb"/></linearGradient></defs>
<rect width="390" height="290" fill="url(#isky)"/>
${cloud(200,56,.8,.95)}${cloud(40,150,.6,.8)}
<g fill="#b9d9ec">${[[18,150,1],[44,160,.8],[352,150,.9],[376,160,.7]].map(([x,y,k])=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0-40L14-14H7L20 4H11L24 22H-24L-11 4H-20L-7-14H-14Z"/>`).join('')}</g>
<path d="M0 176 Q70 156 150 170 T300 160 T390 154 V290 H0Z" fill="#eaf5fc"/>
<path d="M0 190 Q100 174 200 186 T390 178 V290 H0Z" fill="#ffffff"/>
${dots}${flk}
${ic('christmas-tree', 292, 64, 84)}${ic('wrapped-gift', 272, 134, 26)}${ic('wrapped-gift', 360, 140, 22)}${ic('snowman', 246, 128, 30)}
<rect y="214" width="390" height="76" fill="url(#ifade)"/></svg>`;
const css = `
:root{--blue:#d62839;--link:#c81e32;--highlight:#fdecee;--avatar:#ffffff;--avatar-foreground:#d62839;
 --money-gradient:linear-gradient(140deg,#6cc3ee 0%,#2f8fd0 50%,#1b5f9e 100%);--money-behind-1:#2a76b3;--money-behind-2:#1a4f82;
 --glow-phone:#f3f7fb;--glow-main:#f3f7fb;}
#fx-scene{position:absolute;left:0;right:0;top:0;z-index:0;pointer-events:none}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}
.fx-ice{position:absolute;left:18px;top:-3px;pointer-events:none;z-index:5;filter:drop-shadow(0 2px 2px rgba(20,70,120,.18))}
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
    const h = [...document.querySelectorAll('h2')].find(e => /spending/.test(e.textContent) && e.offsetParent); h.style.color = '#12324a'; for (const bt of document.querySelectorAll('button')) { if (/December 2026/.test(bt.textContent) && bt.getBoundingClientRect().top < 80) { bt.style.background = '#ffffff'; bt.style.borderColor = 'transparent'; bt.style.boxShadow = '0 2px 10px rgba(0,30,40,.25)'; } }
    const icy = (w) => { const L=[7,13,9,17,6,11,15,8,12,5]; let d = `M0 0H${w}V9`; let x = w - 10, k = 0; while (x > 12) { const len = L[k++ % L.length]; const half = 3 + (len > 12 ? 1.5 : 0); d += ` L${x + half} 9 Q${x + 1} ${9 + len * 0.6} ${x} ${9 + len} Q${x - 1} ${9 + len * 0.6} ${x - half} 9`; x -= 13 + (k % 3) * 5; } d += ' L0 9Z'; return `<svg class="fx-ice" width="${w}" height="34" viewBox="0 0 ${w} 34"><path d="${d}" fill="#f4fbff"/><path d="M0 0H${w}V6C${w*0.85} 12 ${w*0.7} 4 ${w*0.55} 9S${w*0.25} 4 ${w*0.12} 10 0 6 0 6Z" fill="#ffffff"/></svg>`; };
    const cards = [...document.querySelectorAll('main div')].filter(e => /rounded-\[28px\]/.test(String(e.className)) && /US Dollar/.test(e.textContent) && e.getBoundingClientRect().top < 260 && e.getBoundingClientRect().width > 250);
    const front = cards[0]; console.log('cards', cards.length); if (front) { front.insertAdjacentHTML('afterbegin', icy(Math.round(front.getBoundingClientRect().width) - 36)); }
        const sub = h.nextElementSibling; if (sub) { sub.style.color = '#3e5a70'; }
    for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e);
      if (/rgb\((27, 43, 255|20, 38, 245|43, 98, 255)\)/.test(cs.color)) e.style.color = '#1b5f9e';
      if (/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/g, 'rgba(27, 95, 158'); }
  }, scene);
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'xmas3-1.png' });
  await p.evaluate(() => window.scrollTo(0, 560)); await p.waitForTimeout(300);
  await p.screenshot({ path: 'xmas3-2.png' });
  await b.close();
})();
