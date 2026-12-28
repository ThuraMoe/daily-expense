// Forest theme Home mockup (dark): draws the theme over the real Home on the test server and saves two screenshots.
// Painted deep forest: misty deep-green firs behind the cards (no cartoon, no animation), a crescent moon with moonlight on the money card, owls with glowing eyes, fireflies,
// and low moss in the emptier bottom corner of each card with a firefly or two.
// Needs: npm run test:server (port 5199) and Playwright. First paint the PNGs: node gen-forest.cjs && node gen-deco.cjs
// Run from this folder: node mockup-dark.cjs   -> home-dark.png, home-dark-scrolled.png
const { chromium } = require('playwright');
const b64=(f)=>require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/comp/'+f).toString('base64');
const texs=['tex-moss.jpg','tex-plants.jpg','tex-fern.jpg'].map(f=>'data:image/jpeg;base64,'+b64(f));
const fern='data:image/jpeg;base64,'+b64('tex-fern-card.jpg');
let fs=7;const fr=()=>{fs=(fs*16807)%2147483647;return (fs-1)/2147483646};
let stars='';for(let i=0;i<34;i++)stars+=`<circle cx="${(fr()*390).toFixed(1)}" cy="${(fr()*110).toFixed(1)}" r="${(0.5+fr()*1.1).toFixed(1)}" fill="#fff" opacity="${(0.35+fr()*0.6).toFixed(2)}"/>`;
let flies='';for(let i=0;i<14;i++){const x=292+fr()*98,y=90+fr()*90;flies+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#f7e27a" opacity=".18"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="#fff3a8"/>`}
const scene = `<img src="data:image/png;base64,${require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/comp/deep2-dark.png').toString('base64')}" style="width:100%;height:100%;object-fit:cover;object-position:top;display:block">`;
const css = `
.dark{--blue:#2e7a52;--link:#8cc9a3;--highlight:#17281e;--avatar:#17281e;--avatar-foreground:#9ed6b2;
 --money-gradient:linear-gradient(130deg,rgba(44,106,72,.84),rgba(24,65,45,.9) 48%,rgba(12,37,25,.95));--money-behind-1:#10301f;--money-behind-2:#091d13;
 --page:transparent;--panel:#0b140e;--card:rgba(12,22,16,.95);--border:#213328;--glow-phone:transparent;--glow-main:transparent;--chart-5:#6fb98a;}
#fx-scene{position:fixed;inset:0;z-index:0;pointer-events:none} body,#root{background:#0a130d}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}
`;
const cardDeco = `<img src="data:image/png;base64,${require('fs').readFileSync('/tmp/claude-0/s/699798406211/scratchpad/treeshot' + '/forest-deco-card-dark.png').toString('base64')}" style="display:block;width:170px">`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' });
  const p = await c.newPage();
  await p.addInitScript(() => { let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v;
    db.expenses.users.test.preferences.limits = { show: true, months: { '2026-12': { usd: { month: { v: 600 } } } } }; } }); }); await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
  await p.addStyleTag({ content: css });
  await p.evaluate((s) => { const m = document.querySelector('main'); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = s; m.prepend(d);
    const h = [...document.querySelectorAll('h2')].find(e => /spending/.test(e.textContent) && e.offsetParent); h.style.color = '#e6efe8';
    for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e);
      if (/rgb\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255|154, 163, 255)\)/.test(cs.color)) e.style.color = '#8cc9a3';
      if (/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255)/.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255)/g, 'rgba(0, 0, 0'); }
    for (const e of document.querySelectorAll('main *')) { if (e.children.length === 0 && /^\s*Left\s*$/.test(e.textContent)) { const box = e.parentElement; for (const k of box.querySelectorAll('*')) k.style.color = '#1b4732'; } }
  }, scene);

  await p.evaluate(() => { for (const e of document.querySelectorAll('main *')) { const r = e.getBoundingClientRect(); if (r.height > 0 && r.height <= 8 && r.width <= 28 && /rounded-full/.test(String(e.className))) e.style.background = r.width > 12 ? '#cfe3d5' : 'rgba(207,227,213,.45)'; } });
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
  }, { plantSrc, asp, dark: true });
  console.log(log.join(' | '));

  await p.evaluate(() => { const usd = [...document.querySelectorAll('main *')].find(e => e.children.length === 0 && /^US Dollar$/.test(e.textContent.trim()) && e.offsetParent);
    let card = usd; while (card && !(parseFloat(getComputedStyle(card).borderTopLeftRadius) >= 14 && card.getBoundingClientRect().width >= 280)) card = card.parentElement;
    const m = document.querySelector('main'), mr = m.getBoundingClientRect(), r = card.getBoundingClientRect();
    const mx = r.right + 16, my = r.top - 20; // moon centre: just past the card's top-right corner
    const W = 390, H = r.bottom - mr.top + 40;
    const d = document.createElement('div'); d.id = 'fx-moon';
    d.style.cssText = `position:absolute;left:${-mr.left}px;top:0;width:${W}px;height:${H}px;pointer-events:none;z-index:3`;
    const cx = mx, cy = my - mr.top;
    // soft rays fanning down-left from the moon across the card
    let rays = ''; [[200, 16, .16], [214, 10, .12], [228, 18, .14], [243, 9, .10], [256, 14, .09]].forEach(([a, w, o]) => {
      const L = 520, t = a * Math.PI / 180, a1 = t - w * Math.PI / 360, a2 = t + w * Math.PI / 360;
      rays += `<polygon points="${cx},${cy} ${cx + L * Math.cos(a1)},${cy - L * Math.sin(a1)} ${cx + L * Math.cos(a2)},${cy - L * Math.sin(a2)}" fill="url(#ray)" opacity="${o}"/>`; });
    d.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;overflow:visible">
      <defs>
        <radialGradient id="ray" cx="${cx}" cy="${cy}" r="430" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff6d6" stop-opacity="1"/><stop offset=".55" stop-color="#e9f3dc" stop-opacity=".35"/><stop offset="1" stop-color="#e9f3dc" stop-opacity="0"/></radialGradient>
        <radialGradient id="halo"><stop offset="0" stop-color="#fff4cf" stop-opacity=".55"/><stop offset=".35" stop-color="#f4ecc4" stop-opacity=".18"/><stop offset="1" stop-color="#f4ecc4" stop-opacity="0"/></radialGradient>
        <radialGradient id="disc" cx=".38" cy=".36" r=".7"><stop offset="0" stop-color="#fffdf2"/><stop offset=".6" stop-color="#f6efcf"/><stop offset="1" stop-color="#e2d6a6"/></radialGradient>
        <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
        <filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter>
      <mask id="cres" maskUnits="userSpaceOnUse" x="${cx - 60}" y="${cy - 60}" width="120" height="120"><rect x="${cx - 60}" y="${cy - 60}" width="120" height="120" fill="#fff"/><circle cx="${cx + 9}" cy="${cy - 7}" r="17" fill="#000"/></mask><clipPath id="lit"><rect x="${cx - 40}" y="${cy}" width="80" height="40" transform="rotate(45 ${cx} ${cy})"/></clipPath>
      </defs>
      <g filter="url(#soft)" style="mix-blend-mode:screen">${rays}</g>
      <circle cx="${cx}" cy="${cy}" r="120" fill="url(#halo)" style="mix-blend-mode:screen"/>
      <g filter="url(#glow)" opacity=".6"><circle cx="${cx}" cy="${cy}" r="21" fill="#fff6d8" mask="url(#cres)"/></g>
      <circle cx="${cx}" cy="${cy}" r="19" fill="url(#disc)" mask="url(#cres)"/>
    </svg>`;
    m.appendChild(d);
    // moonlight resting on the card itself: a gentle sheen in its top-right
    const sh = document.createElement('div'); sh.style.cssText = 'position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(120% 90% at 100% 0%,rgba(255,244,205,.20),rgba(255,244,205,.06) 45%,transparent 70%)';
    if (getComputedStyle(card).position === 'static') card.style.position = 'relative'; card.appendChild(sh);
  });
  await p.waitForTimeout(400);
  await p.screenshot({ path: '/tmp/claude-0/s/699798406211/scratchpad/plants' + '/m4-home-dark.png' });
  await p.evaluate(() => window.scrollTo(0, 560)); await p.waitForTimeout(300);
  await p.screenshot({ path: '/tmp/claude-0/s/699798406211/scratchpad/plants' + '/m4-home-dark-scrolled.png' });
  await b.close();
})();
