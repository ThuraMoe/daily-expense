// New Year mockup: the real app (test server on :5199) with the New Year look added on top.
// Usage: node mockup.cjs <light|dark> <out.png>   PC: VW=1440 VH=900 node mockup.cjs light out.png
// Writes out-1.png (top), out-2.png and out-3.png (scrolled).
const { chromium } = require('playwright');
const fs = require('fs');
const icons = require('./icons.json');
const MODE = process.argv[2] || 'light';
const OUT = process.argv[3] || `ny-${MODE}.png`;
const D = MODE === 'dark';
const ic = (n, x, y, s, extra = '') => { const i = icons.icons[n]; const w = i.width || icons.width || 32, h = i.height || icons.height || 32;
  return `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 ${w} ${h}" ${extra}>${i.body}</svg>`; };
const bgimg = fs.readFileSync(__dirname + '/../reference/asset-crops/background.png').toString('base64');
const font = fs.readFileSync(__dirname + '/great-vibes.woff2').toString('base64');

let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
// Gold firework burst: rays with a dot at the end.
const { fw } = require('./firework.cjs');
// Real-looking firework. Light mode: deeper tips so they show on the pale cards.
const burst = (x, y, r, o = 1, col = '#f2b33d', n = 16) => {
  if (col === '#ffe08a') return fw(x, y, r, o, '#ffd36b', 18, 4, '#fff6dc');
  const pink = /^#(ff9ec7|e98bb5)$/i.test(col);
  const c = pink ? (D ? '#ff8cc0' : '#ef6fa8') : (D ? '#ffbf4a' : '#f6a623');
  const tip = pink ? (D ? '#ffe3f0' : '#d94d8f') : (D ? '#fff4cf' : '#e07b12');
  return fw(x, y, r, o, c, Math.round(n * 1.05), Math.round(x + y), tip);
};
const twinkle = (x, y, s, col = '#f2b33d', o = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-6 L1.3-1.3 6 0 1.3 1.3 0 6-1.3 1.3-6 0-1.3-1.3Z" fill="${col}" opacity="${o}"/>`;
// Sky lantern: warm paper lantern with a glow (not the red hanging kind).
const lantern = (x, y, s, o = 1) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><circle cx="0" cy="2" r="16" fill="#ffb347" opacity=".22"/>
<path d="M-6-11 Q0-13 6-11 L7.5 8 Q0 10.5-7.5 8Z" fill="url(#lan)"/><path d="M-2-11 L-2.6 8.6 M2-11 L2.6 8.6" stroke="#e0782c" stroke-width=".5" opacity=".6"/><ellipse cx="0" cy="8.4" rx="5" ry="1.5" fill="#fff2b8"/></g>`;

const VW = +(process.env.VW || 390); const VH = +(process.env.VH || 844); const PC = VW >= 768;
const W = PC ? VW : 390; const X = (x) => (PC ? x * W / 390 : x);
// Hanging paper lanterns on a bare branch (top-left corner, behind the avatar), as in the owner's picture.
const hl = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><line x1="0" y1="-14" x2="0" y2="-4" stroke="#7a4a2a" stroke-width=".8"/><circle cx="0" cy="6" r="18" fill="#ffb24d" opacity=".25"/>
<ellipse cx="0" cy="6" rx="10" ry="11" fill="url(#hlan)"/><path d="M-5-4.5 Q-9 6-5 16.5 M5-4.5 Q9 6 5 16.5 M0-5 V17" stroke="#b8341e" stroke-width=".6" fill="none" opacity=".55"/>
<rect x="-4" y="-6" width="8" height="3" rx="1" fill="#8a3a1a"/><rect x="-4" y="15.5" width="8" height="3" rx="1" fill="#8a3a1a"/><line x1="0" y1="18.5" x2="0" y2="26" stroke="#d9a23a" stroke-width="1"/></g>`;
const hang = `<path d="M-6 8 Q30 22 56 16 Q66 14 74 18" stroke="#6b3f24" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M38 18 Q50 34 46 50" stroke="#6b3f24" stroke-width="1.8" fill="none"/>
${[[20,36],[34,34],[58,30],[70,30]].map(([x,y])=>`<circle cx="${x}" cy="${y-14}" r="2.6" fill="#f6c7d8"/><circle cx="${x+3}" cy="${y-17}" r="2" fill="#fbdbe6"/>`).join('')}
${hl(14, 44, 0.9)}${hl(48, 52, 0.75)}`;
const sky = D
  ? ['#120c2e', '#2a1a55', '#4b2a73', '#7a3f78']
  : ['#cdbfea', '#e3cfe6', '#f6d5c4', '#fbe6cf'];
const page = D ? '#151029' : '#f6ebf6';
let stars = ''; if (D) for (let i = 0; i < 40; i++) stars += `<circle cx="${(rnd() * W).toFixed(1)}" cy="${(rnd() * 150).toFixed(1)}" r="${(0.5 + rnd() * 1.2).toFixed(1)}" fill="#fff" opacity="${(0.3 + rnd() * 0.6).toFixed(2)}"/>`;
const scene = `<svg width="100%" height="330" viewBox="0 0 ${W} 330" preserveAspectRatio="xMidYMin slice" style="display:block">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".45" stop-color="${sky[1]}"/><stop offset=".72" stop-color="${sky[2]}"/><stop offset="1" stop-color="${page}"/></linearGradient>
<radialGradient id="sun"><stop offset="0" stop-color="${D ? '#ffcf7a' : '#fff1c4'}" stop-opacity="${D ? '.55' : '1'}"/><stop offset=".35" stop-color="#ffc276" stop-opacity="${D ? '.35' : '.7'}"/><stop offset="1" stop-color="#ffc276" stop-opacity="0"/></radialGradient>
<radialGradient id="hlan" cx=".4" cy=".35"><stop offset="0" stop-color="#ffd27a"/><stop offset=".55" stop-color="#ff7a3a"/><stop offset="1" stop-color="#d8401f"/></radialGradient><linearGradient id="lan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#ff8a3d"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${page}" stop-opacity="0"/><stop offset="1" stop-color="${page}"/></linearGradient></defs>
<rect width="${W}" height="330" fill="url(#sky)"/>${stars}
<circle cx="${PC ? W - 140 : 330}" cy="118" r="${D ? 70 : 84}" fill="url(#sun)"/>
${burst(PC ? W * 0.66 : 258, PC ? 56 : 40, PC ? 44 : 30, 0.95, D ? '#ffd98a' : '#e8a93a', 20)}${burst(PC ? W * 0.6 : 214, 74, PC ? 16 : 10, 0.6)}
${twinkle(X(200), 20, 0.6, '#f2b33d', 0.8)}${twinkle(X(368), 30, 0.5, '#f2b33d', 0.7)}${twinkle(X(150), 88, 0.45, '#f2b33d', 0.6)}
${hang}
<g transform="scale(${W / 390} 1)"><path d="M196 150 L250 116 L282 132 L320 102 L360 126 L390 112 V180 H196Z" fill="${D ? '#3a2463' : '#b9a3d9'}" opacity="${D ? 1 : 0.75}"/>
<path d="M240 160 L292 132 L330 150 L362 136 L390 146 V190 H240Z" fill="${D ? '#2b1a4d' : '#9f86c9'}" opacity="${D ? 1 : 0.7}"/>
</g><rect y="150" width="${W}" height="180" fill="url(#fade)"/></svg>`;

// Money card art: sunset glow and mountains at the bottom, a few bursts.
const cardArt = `<svg width="100%" height="100%" viewBox="0 0 350 260" preserveAspectRatio="xMidYMax slice" style="position:absolute;inset:0;border-radius:inherit">
<defs><radialGradient id="csun" cx="50%" cy="50%"><stop offset="0" stop-color="#ffe3a0" stop-opacity="${D ? '.55' : '.85'}"/><stop offset=".4" stop-color="#ff9f6b" stop-opacity="${D ? '.25' : '.4'}"/><stop offset="1" stop-color="#ff9f6b" stop-opacity="0"/></radialGradient></defs>
<circle cx="190" cy="150" r="120" fill="url(#csun)"/>
<path d="M0 214 L60 186 L104 200 L160 168 L214 192 L262 170 L320 196 L350 186 V260 H0Z" fill="${D ? '#2a1850' : '#4a2c86'}" opacity=".55"/>
<path d="M0 236 L70 208 L130 226 L196 200 L260 222 L350 204 V260 H0Z" fill="${D ? '#1d1040' : '#3b2170'}" opacity=".6"/>
${twinkle(258, 62, 0.45, '#ffd87a', 0.8)}${twinkle(118, 22, 0.4, '#ffd87a', 0.6)}
</svg>`;

const accent = D ? '#b9a0ff' : '#5b37b0';
const css = `
@font-face{font-family:'NY Script';src:url(data:font/woff2;base64,${font}) format('woff2');}
html,html[data-theme],html.dark{--blue:${D ? '#7a52d6' : '#5b37b0'} !important;--link:${accent} !important;--highlight:${D ? '#2a2050' : '#efe7fb'} !important;
 --money-gradient:${D ? 'linear-gradient(135deg,#5a3aa0 0%,#3f2580 50%,#2a1760 100%)' : 'linear-gradient(135deg,#7b5bc9 0%,#5f3fb0 48%,#43288a 100%)'} !important;
 --money-behind-1:${D ? '#2c1a62' : '#4a2c8e'} !important;--money-behind-2:${D ? '#1e1148' : '#341d6c'} !important;--money-left:${D ? '#3f2580' : '#4b2c95'} !important;
 --ring-near:#f5b73b !important;--glow-phone:${page} !important;--glow-main:${page} !important;--money-shadow:rgba(70,40,140,.35) !important;--button-shadow:rgba(80,45,160,.35) !important;
 --avatar:${D ? '#2a2050' : '#fff'} !important;--avatar-foreground:${accent} !important;--chart-violet:${D ? '#c58cff' : '#8a2be2'} !important;}
html.dark{--card:#201838 !important;--popover:#201838 !important;--panel:#171030 !important;--soft:#251c42 !important;--border:rgba(255,255,255,.08) !important;--background:#151029 !important;}
html:not(.dark){--card:#fffaf4 !important;--panel:#f5ede6 !important;--soft:#f8f1ea !important;--border:#efe4da !important;--background:#fbf5ef !important;}
body,#root,main{background:${page} !important}
#fx-scene{position:absolute;left:0;right:0;top:0;z-index:0;pointer-events:none}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}
.ny-title{font-family:'NY Script',cursive;color:${D ? '#ffd77a' : '#b9781a'};text-shadow:${D ? '0 2px 10px rgba(40,10,80,.55)' : '0 1px 0 rgba(255,255,255,.7),0 2px 12px rgba(255,220,160,.9)'};line-height:.92;text-align:center;transform:rotate(-6deg);pointer-events:none}
.ny-deco{position:absolute;pointer-events:none;z-index:0}
`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: !PC, isMobile: !PC, deviceScaleFactor: PC ? 1 : 2, colorScheme: D ? 'dark' : 'light' });
  const p = await c.newPage();
  await p.addInitScript((d) => {
    localStorage.setItem('appearance', JSON.stringify({ theme: 'color', color: 'blue', seasonal: false, animations: true }));
    localStorage.setItem('theme', d ? 'dark' : 'light');
    let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v;
      db.expenses.users.test.preferences.limits = { show: true, months: { '2026-12': { usd: { month: { v: 1160 } } } } };
      const dd = db.expenses.users.test['daily-expenses']; if (dd) delete dd['2026-12-28'];
      db.expenses.users.test.preferences.appearance = { theme: 'color', color: 'blue', seasonal: false, animations: true }; } });
  }, D);
  await p.clock.setFixedTime(new Date('2026-12-28T10:00:00'));
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
  await p.evaluate((d) => { document.documentElement.classList.toggle('dark', d); }, D);
  await p.addStyleTag({ content: css });
  await p.evaluate(({ scene, cardArt, D, bgimg, PC, A, gift, spark, lan, hills, chartArt, tw }) => {
    const m = document.querySelector('main'); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = (D || PC) ? scene : `<img src="data:image/png;base64,${bgimg}" style="display:block;width:100%;height:auto">`; m.prepend(d);
    const h = [...document.querySelectorAll('h2')].find(e => /spending/.test(e.textContent) && e.offsetParent);
    h.style.color = D ? '#fff' : '#2a1458';
    const sub = h.parentElement.querySelector('p,span:not(:empty)'); 
    // Money card: taller, so the greeting sits in the middle without touching the numbers or the ring.
    const money = [...document.querySelectorAll('.bg-money')].find(e => getComputedStyle(e).opacity === '1' && e.getBoundingClientRect().width > 200);
    const card = money.parentElement;
    if (!PC) { let el = card; for (let i = 0; i < 3 && el; i++, el = el.parentElement) { const hh = el.getBoundingClientRect().height; el.style.height = (hh + 54) + 'px'; el.style.minHeight = (hh + 54) + 'px'; } }
    if (!PC) for (const sib of card.parentElement.children) if (sib !== card) { const hh = sib.getBoundingClientRect().height; if (hh > 150) sib.style.height = (hh + 54) + 'px'; }
    const art = document.createElement('div'); art.style.cssText = 'position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none'; art.innerHTML = cardArt; money.after(art);
    const t = document.createElement('div'); t.className = 'ny-title';
    t.innerHTML = '<div style="font-size:22px">Happy</div><div style="font-size:30px;margin-left:8px">New Year</div><div style="font-size:26px;margin-left:30px">2027</div>';
    t.style.cssText += 'position:absolute;left:118px;top:30px;z-index:2;transform:rotate(-7deg)';
    t.style.color = '#ffd77a'; t.style.textShadow = '0 2px 10px rgba(40,10,80,.5)';
    if (PC) { const rg = document.createRange(); rg.selectNodeContents(h); const hb = rg.getBoundingClientRect(), mb = m.getBoundingClientRect();
      t.innerHTML = '<span style="font-size:32px">Happy New Year</span> <span style="font-size:34px;margin-left:4px">2027</span>';
      t.style.cssText = t.style.cssText.replace(/left:[^;]+;top:[^;]+;/, '') + `;left:${Math.round(hb.right - mb.left + 28)}px;top:${Math.round(hb.top - mb.top + 2)}px;white-space:nowrap;transform:rotate(-4deg)`;
      t.style.color = D ? '#ffd77a' : '#b9781a'; t.style.textShadow = D ? '0 2px 10px rgba(40,10,80,.55)' : '0 1px 0 rgba(255,255,255,.7),0 2px 12px rgba(255,220,160,.9)';
      m.appendChild(t);
      // Fit the gap between the title and the By category card: shrink, never overlap.
      const catEl = [...document.querySelectorAll('h2,h3')].find(e => /^By category$/.test(e.textContent.trim()) && e.offsetParent);
      const limit = catEl ? catEl.closest('.bg-card').getBoundingClientRect().left - 16 : innerWidth;
      for (let k = 0; k < 12 && t.getBoundingClientRect().right > limit; k++) t.querySelectorAll('span').forEach(sp => sp.style.fontSize = (parseFloat(sp.style.fontSize) * 0.95) + 'px');
    } else card.appendChild(t);
    const l = document.createElement('div'); l.style.cssText = PC ? 'position:absolute;left:46%;top:14px;width:22px;height:30px;z-index:2;pointer-events:none' : 'position:absolute;left:92px;top:72px;width:22px;height:30px;z-index:2;pointer-events:none'; l.innerHTML = lan; card.appendChild(l);
    const g = document.createElement('div'); g.style.cssText = 'position:absolute;right:-12px;bottom:-14px;width:64px;height:64px;z-index:3;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(40,10,80,.35))'; g.innerHTML = gift; card.appendChild(g);
    const cardOf = (re) => { const e = [...document.querySelectorAll('h2,h3,p,span,div')].find(x => re.test(x.textContent.trim()) && x.children.length === 0 && x.offsetParent); return e && e.closest('.bg-card'); };
    const add = (cd, html, style) => { cd.style.position = 'relative'; cd.style.overflow = 'hidden'; const dv = document.createElement('div'); dv.className = 'ny-deco'; dv.style.cssText += style; dv.innerHTML = html; cd.prepend(dv);
      [...cd.children].forEach(ch => { if (ch !== dv && !ch.classList.contains('ny-deco') && getComputedStyle(ch).position === 'static') { ch.style.position = 'relative'; ch.style.zIndex = '1'; } }); };
    const bsvg = (s, o) => `<svg viewBox="0 0 64 64" width="${s}" height="${s}" style="opacity:${o}">${A}${tw}</svg>`;
    // Today card: a burst each side of the empty message, hills with small firs at the bottom.
    const today = cardOf(/^Today, \d+/);
    if (today) { add(today, hills, 'left:0;right:0;bottom:0;height:56px');
      add(today, bsvg(58, .9), PC ? 'left:12%;top:62px;width:58px;height:58px' : 'left:22px;top:62px;width:58px;height:58px'); add(today, bsvg(50, .8), PC ? 'right:14%;top:56px;width:50px;height:50px' : 'right:16px;top:52px;width:50px;height:50px'); }
    // By category: big gold bursts both sides of the donut.
    const cat = cardOf(/^By category$/);
    if (cat && !PC) { add(cat, bsvg(96, .95), 'left:30px;top:58px;width:96px;height:96px'); add(cat, bsvg(80, .9), 'right:28px;top:46px;width:80px;height:80px'); }
    if (cat && PC) { const cw = cat.getBoundingClientRect().width; add(cat, bsvg(84, .95), `left:${Math.round(cw * 0.36)}px;top:18px;width:84px;height:84px`); add(cat, bsvg(64, .85), `left:${Math.round(cw * 0.44)}px;bottom:14px;width:64px;height:64px`); }
    // Top titles: soft lilac inner cards.
    const tt = cardOf(/^Top titles$/);
    if (tt) for (const e of tt.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width > 120 && r.width < 200 && r.height > 90 && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)') e.style.background = D ? '#2c2150' : '#f1e8f8'; }
    // Daily spending: sunset and hills behind the line, bottom-right.
    const ch = cardOf(/^Daily spending$/);
    if (ch) add(ch, chartArt, 'left:0;right:0;bottom:0;height:120px;opacity:.6');
    if (PC) for (const bt of document.querySelectorAll('button')) if (/^\s*Add expense\s*$/.test(bt.textContent) && bt.offsetParent && bt.getBoundingClientRect().top < 120) {
      bt.style.background = D ? 'linear-gradient(135deg,#7a52d6,#4e2ea8)' : 'linear-gradient(135deg,#7b5bc9,#4f2f9e)'; bt.style.boxShadow = '0 6px 18px rgba(80,45,160,.35), inset 0 1px 0 rgba(255,255,255,.3)'; }
    // Big Add expense button: purple gradient, plus sign, sparklers both sides.
    for (const bt of document.querySelectorAll('button')) {
      if (/^\s*Add expense\s*$/.test(bt.textContent) && bt.getBoundingClientRect().height > 44 && !PC) {
        bt.style.background = D ? 'linear-gradient(135deg,#7a52d6,#4e2ea8)' : 'linear-gradient(135deg,#7b5bc9,#4f2f9e)';
        bt.style.boxShadow = '0 8px 22px rgba(80,45,160,.4), inset 0 1px 0 rgba(255,255,255,.3)'; bt.style.position = 'relative'; bt.style.overflow = 'hidden';
        const svg = bt.querySelector('svg, img'); if (svg) svg.outerHTML = '<span style="font-size:26px;font-weight:400;line-height:1;margin-right:2px">+</span>';
        bt.insertAdjacentHTML('beforeend', `<span style="position:absolute;left:14%;top:50%;transform:translateY(-50%);width:40px;height:40px;pointer-events:none">${spark}</span><span style="position:absolute;right:14%;top:50%;transform:translateY(-50%);width:40px;height:40px;pointer-events:none">${spark}</span>`);
      } }
  }, { scene, cardArt, D, bgimg, PC,
    A: burst(32, 32, 29, 1, D ? '#ffd98a' : '#eaa63a', 20), tw: twinkle(56, 56, 0.4, '#f2b33d', 0.8),
    gift: ic('wrapped-gift', 4, 4, 52).replace('<svg ', '<svg style="display:block;position:absolute;left:4px;top:4px" ') + `<svg style="position:absolute;left:-8px;bottom:0" width="40" height="26" viewBox="0 0 40 26">${ic('evergreen-tree', 0, 6, 20)}${ic('evergreen-tree', 12, 2, 24)}</svg>`,
    lan: `<svg viewBox="-12 -16 24 30" width="22" height="30"><defs><linearGradient id="lan2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#ff8a3d"/></linearGradient></defs><circle cx="0" cy="0" r="12" fill="#ffb347" opacity=".25"/><path d="M-6-11 Q0-13 6-11 L7.5 8 Q0 10.5-7.5 8Z" fill="url(#lan2)"/><ellipse cx="0" cy="8.4" rx="5" ry="1.5" fill="#fff2b8"/></svg>`,
    hills: `<svg viewBox="0 0 350 56" preserveAspectRatio="none" width="100%" height="56"><path d="M0 44 Q90 26 180 40 T350 30 V56 H0Z" fill="${D ? '#2e2252' : '#efe3f3'}"/><path d="M0 50 Q120 38 230 48 T350 44 V56 H0Z" fill="${D ? '#251b45' : '#f6ecf5'}"/>${ic('evergreen-tree', 300, 8, 30)}${ic('evergreen-tree', 322, 14, 24)}${ic('evergreen-tree', 284, 18, 20)}</svg>`,
    chartArt: `<svg viewBox="0 0 350 120" preserveAspectRatio="xMaxYMax slice" width="100%" height="120"><defs><radialGradient id="ksun2"><stop offset="0" stop-color="#ffe3a0" stop-opacity="${D ? .5 : .9}"/><stop offset=".45" stop-color="#ffc27a" stop-opacity="${D ? .25 : .45}"/><stop offset="1" stop-color="#ffc27a" stop-opacity="0"/></radialGradient></defs>
      <circle cx="290" cy="64" r="62" fill="url(#ksun2)"/><circle cx="290" cy="66" r="18" fill="${D ? '#f3c46a' : '#ffd88a'}" opacity="${D ? .6 : .85}"/>
      <path d="M150 120 L220 74 L262 92 L310 60 L350 80 V120Z" fill="${D ? '#3a2463' : '#d9c6ea'}" opacity="${D ? .85 : .9}"/><path d="M200 120 L262 96 L310 108 L350 96 V120Z" fill="${D ? '#2b1a4d' : '#c7b0e0'}"/></svg>`,
    spark: `<svg viewBox="-20 -20 40 40" width="40" height="40">${burst(0, 0, 17, 0.95, '#ffe08a', 16)}</svg>` });
  await p.waitForTimeout(500);
  await p.screenshot({ path: OUT.replace('.png', '-1.png') });
  for (const [i, y] of [[2, 520], [3, 1200]]) { await p.evaluate((y) => { window.scrollTo(0, y); for (const e of document.querySelectorAll('*')) { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 50) e.scrollTop = y; } }, y); await p.waitForTimeout(400);
    await p.screenshot({ path: OUT.replace('.png', `-${i}.png`) }); }
  await b.close();
})();
