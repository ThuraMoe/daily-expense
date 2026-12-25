// christmas theme Home mockup (dark): draws the theme over the real Home on the test server and saves two screenshots.
// Needs: npm run test:server (port 5199), Playwright, and the Fluent Emoji icon set:
//   npm pack @iconify-json/fluent-emoji-flat && tar xzf iconify-json-fluent-emoji-flat-*.tgz
//   FLUENT_ICONS=$PWD/package/icons.json node .ai-rules/design/themes/christmas/mockup-dark.cjs
const { chromium } = require('playwright');
const icons = require(process.env.FLUENT_ICONS || './icons.json');
const ic = (n, x, y, s, extra = '') => { const i = icons.icons[n]; const w = i.width || icons.width || 32, h = i.height || icons.height || 32;
  return `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 ${w} ${h}" ${extra}>${i.body}</svg>`; };
const flake=(x,y,r,o)=>`<g transform="translate(${x} ${y})" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity="${o}">${[0,60,120].map(a=>`<line x1="0" y1="-${r}" x2="0" y2="${r}" transform="rotate(${a})"/>`).join('')}</g>`;
let sd=5;const rnd=()=>{sd=(sd*16807)%2147483647;return (sd-1)/2147483646};
let snowDots='';for(let i=0;i<46;i++)snowDots+=`<circle cx="${(rnd()*390).toFixed(1)}" cy="${(rnd()*200).toFixed(1)}" r="${(0.8+rnd()*1.8).toFixed(1)}" fill="#fff" opacity="${(0.45+rnd()*0.5).toFixed(2)}"/>`;
let flakes='';for(let i=0;i<9;i++)flakes+=flake((rnd()*390).toFixed(0),(rnd()*150).toFixed(0),(3+rnd()*3).toFixed(1),(0.5+rnd()*0.4).toFixed(2));
let sd3=11;const R=()=>{sd3=(sd3*16807)%2147483647;return (sd3-1)/2147483646};
const greens=['#173d22','#1f4d2b','#2d6a3a','#245a31','#3b7a45'];
const branch=(x,y,ang,len,k=1)=>{let o='';const rad=ang*Math.PI/180;const dx=Math.cos(rad),dy=Math.sin(rad);
 o+=`<path d="M${x} ${y} q${dx*len/2-dy*6} ${dy*len/2+dx*6} ${dx*len} ${dy*len}" stroke="#4a3322" stroke-width="${1.6*k}" fill="none"/>`;
 for(let t=0;t<len;t+=2.2*k){const px=x+dx*t,py=y+dy*t;const nl=(13-t/len*6)*k*(0.8+R()*0.4);
  for(const sgn of [-1,1]){const na=rad+sgn*(0.75+R()*0.35);o+=`<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${(px+Math.cos(na)*nl).toFixed(1)}" y2="${(py+Math.sin(na)*nl).toFixed(1)}" stroke="${greens[Math.floor(R()*5)]}" stroke-width="${(1.3*k).toFixed(2)}" stroke-linecap="round"/>`}}
 return o;};
const berries=(x,y)=>[[0,0],[5,-3],[4,4],[-4,3]].map(([a,b])=>`<circle cx="${x+a}" cy="${y+b}" r="3.2" fill="url(#berry)"/>`).join('');
const bauble=(x,top,y,r,kind)=>`<line x1="${x}" y1="${top}" x2="${x}" y2="${y-r}" stroke="#c9a24a" stroke-width="0.8"/><rect x="${x-r*0.32}" y="${y-r-4}" width="${r*0.64}" height="5" rx="1" fill="#b8913c"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${kind})"/><ellipse cx="${x-r*0.35}" cy="${y-r*0.4}" rx="${r*0.28}" ry="${r*0.18}" fill="#fff" opacity=".55"/>`;
let spark='';for(let i=0;i<26;i++){const x=200+R()*190,y=R()*150;spark+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.8+R()*2.2).toFixed(1)}" fill="#f3d48a" opacity="${(0.45+R()*0.5).toFixed(2)}"/>`}
let left='';for(const [x,y,a,l] of [[-10,-6,40,90],[-6,30,15,70],[20,-10,70,60],[-12,70,-10,46]])left+=branch(x,y,a,l,0.9);
let right='';for(const [x,y,a,l] of [[400,-8,140,110],[402,40,165,80],[360,-12,115,70],[300,-14,95,40],[404,90,190,50],[250,-12,80,34]])right+=branch(x,y,a,l,1);
const scene = `<svg width="100%" height="270" viewBox="0 0 390 270" preserveAspectRatio="xMidYMin slice" style="display:block">
<defs><linearGradient id="cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24100f"/><stop offset=".7" stop-color="#170b0c"/><stop offset="1" stop-color="#120a0c"/></linearGradient>
<radialGradient id="gold" cx=".35" cy=".3"><stop offset="0" stop-color="#fff1c2"/><stop offset=".45" stop-color="#d9b35a"/><stop offset="1" stop-color="#8a6420"/></radialGradient>
<radialGradient id="red" cx=".35" cy=".3"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".45" stop-color="#b3182d"/><stop offset="1" stop-color="#5a0812"/></radialGradient>
<radialGradient id="berry" cx=".35" cy=".3"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#a3111f"/></radialGradient></defs>
<rect width="390" height="270" fill="url(#cream)"/>
${spark}${left}${right}
${berries(34,40)}${berries(12,78)}${berries(352,62)}${berries(318,30)}
${bauble(300,0,96,13,'gold')}${bauble(338,0,128,11,'red')}${bauble(372,0,92,10,'gold')}${bauble(276,0,58,8,'red')}
<path d="M20 70 q30 20 50 0" stroke="#c9a24a" stroke-width="1.4" fill="none" opacity=".7"/>
</svg>`;
const css = `
.dark{--blue:#b8243a;--link:#e8c170;--highlight:#3a1a20;--avatar:#3a1a20;--avatar-foreground:#f0c36d;--page:#120a0c;--panel:#120a0c;--card:#1f1416;--border:#33242a;--chart-1:#e8c170;--chart-2:#c084fc;--chart-4:#ff7a9c;
 --money-gradient:linear-gradient(140deg,#b3243a 0%,#8e1b2c 50%,#5a0f1c 100%);--money-behind-1:#6e1422;--money-behind-2:#470b15;
 --glow-phone:#120a0c;--glow-main:#120a0c;}
body,#root{background:#120a0c}
#fx-scene{position:absolute;left:0;right:0;top:0;z-index:0;pointer-events:none}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}
.fx-gold{position:absolute;inset:7px;border:1px solid rgba(233,200,128,.6);border-radius:22px;pointer-events:none;z-index:5}
`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' });
  const p = await c.newPage(); p.on('console', m => console.log(m.text()));
  await p.addInitScript(() => { let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v;
    db.expenses.users.test.preferences.limits = { show: true, months: { '2026-12': { usd: { month: { v: 600 } } } } }; } }); }); await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
  await p.addStyleTag({ content: css });
  await p.evaluate((s) => { const m = document.querySelector('main'); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = s; m.prepend(d);
    const h = [...document.querySelectorAll('h2')].find(e => /spending/.test(e.textContent) && e.offsetParent); h.style.color = '#f7e9d6'; for (const bt of document.querySelectorAll('button')) { if (/December 2026/.test(bt.textContent) && bt.getBoundingClientRect().top < 80) { bt.style.background = '#2a1b1f'; bt.style.borderColor = 'transparent'; bt.style.boxShadow = '0 2px 10px rgba(0,30,40,.25)'; } }
    const icy = (w) => { const L=[7,13,9,17,6,11,15,8,12,5]; let d = `M0 0H${w}V9`; let x = w - 10, k = 0; while (x > 12) { const len = L[k++ % L.length]; const half = 3 + (len > 12 ? 1.5 : 0); d += ` L${x + half} 9 Q${x + 1} ${9 + len * 0.6} ${x} ${9 + len} Q${x - 1} ${9 + len * 0.6} ${x - half} 9`; x -= 13 + (k % 3) * 5; } d += ' L0 9Z'; return `<svg class="fx-ice" width="${w}" height="34" viewBox="0 0 ${w} 34"><path d="${d}" fill="#f4fbff"/><path d="M0 0H${w}V6C${w*0.85} 12 ${w*0.7} 4 ${w*0.55} 9S${w*0.25} 4 ${w*0.12} 10 0 6 0 6Z" fill="#ffffff"/></svg>`; };
    const cards = [...document.querySelectorAll('main div')].filter(e => /rounded-\[28px\]/.test(String(e.className)) && /US Dollar/.test(e.textContent) && e.getBoundingClientRect().top < 260 && e.getBoundingClientRect().width > 250);
    const front = cards[0]; console.log('cards', cards.length); if (front) { front.insertAdjacentHTML('afterbegin', '<div class="fx-gold"></div>'); }
    const catCard = [...document.querySelectorAll('main section')].find(e => /^By category/.test(e.textContent.trim()) && e.offsetParent);
    if (catCard) { const w = Math.round(catCard.getBoundingClientRect().width); const H = 118;
      const scal = (x1, x2, y, n, d) => { let o = ''; const st = (x2 - x1) / n; for (let i = 0; i < n; i++) { const a = x2 - st * i, b = a - st; o += ` Q${((a + b) / 2).toFixed(1)} ${(y + d).toFixed(1)} ${b.toFixed(1)} ${y.toFixed(1)}`; } return o; };
      const tree = (cx, base, h) => { const L = 6; let o = `<ellipse cx="${cx}" cy="${base+1}" rx="${h*0.34}" ry="3" fill="#0a0607" opacity=".7"/><rect x="${cx-3}" y="${base-10}" width="6" height="11" rx="1" fill="#5a3b26"/>`;
        for (let i = 0; i < L; i++) { const t = i / L; const yb = base - 8 - h * 0.86 * t; const yt = yb - h * 0.3; const ww = h * 0.72 * (1 - t * 0.82); const x1 = cx - ww / 2, x2 = cx + ww / 2;
          o += `<path d="M${cx} ${yt.toFixed(1)} L${x2.toFixed(1)} ${yb.toFixed(1)}${scal(x1, x2, yb, 4, 4)} Z" fill="${['#1b4527','#1f4d2b','#245a31','#285f35','#2d6a3a','#336f3f'][i]}"/>`;
          const sy = yt + (yb - yt) * 0.62, sx1 = cx - ww * 0.36, sx2 = cx + ww * 0.36;
          o += `<path d="M${cx} ${(yt - 1).toFixed(1)} L${(sx2 + 2).toFixed(1)} ${sy.toFixed(1)}${scal(sx1 - 2, sx2 + 2, sy, 3, 5)} Z" fill="#9aa5b1"/>`;
          o += `<path d="M${cx} ${(yt - 1.5).toFixed(1)} L${sx2.toFixed(1)} ${(sy - 2).toFixed(1)}${scal(sx1, sx2, sy - 2, 3, 4.5)} Z" fill="#ffffff"/>`; }
        return o + `<circle cx="${cx}" cy="${base - 8 - h * 1.12}" r="2" fill="#fff"/>`; };
      let dots = ''; let q = 3; const r = () => { q = (q*16807)%2147483647; return (q-1)/2147483646; }; for (let i=0;i<22;i++) { const dx = r()*w, dy = 34 + r()*44; dots += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${(1+r()*1.6).toFixed(1)}" fill="#fff" stroke="#d3dee8" stroke-width=".6"/>`; }
      const svg = `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" style="position:absolute;left:0;bottom:0;pointer-events:none;display:block"><defs><linearGradient id="snowbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2228" stop-opacity="0"/><stop offset="1" stop-color="#2c252b"/></linearGradient></defs><rect width="${w}" height="${H}" fill="url(#snowbg)"/>${dots}
        <path d="M0 ${H-30} Q${w*0.2} ${H-46} ${w*0.42} ${H-30} T${w*0.8} ${H-30} T${w} ${H-42} V${H} H0Z" fill="#4a434b"/>
        ${tree(w-112, H-24, 52)}${tree(w-32, H-26, 60)}${tree(w-70, H-18, 84)}${tree(30, H-20, 44)}
        <path d="M0 ${H-18} Q${w*0.22} ${H-32} ${w*0.48} ${H-18} T${w} ${H-22} V${H} H0Z" fill="#d6dbe2"/>
        <path d="M0 ${H-18} Q${w*0.22} ${H-32} ${w*0.48} ${H-18} T${w} ${H-22}" fill="none" stroke="#aab2bd" stroke-width="1.2"/></svg>`;
      catCard.style.position = 'relative'; catCard.style.overflow = 'hidden'; catCard.style.paddingBottom = (parseFloat(getComputedStyle(catCard).paddingBottom) + 86) + 'px';
      catCard.insertAdjacentHTML('beforeend', svg); }
    if (catCard) { const w = Math.round(catCard.getBoundingClientRect().width);
      const wireP = (t) => { const x0 = w*0.46, x1 = w + 4; const x = x0 + (x1 - x0)*t; const y = 2 + 34*Math.sin(Math.PI*t*0.92) + 14*t; return [x, y]; };
      let wire = 'M'; for (let i = 0; i <= 40; i++) { const [x, y] = wireP(i/40); wire += `${x.toFixed(1)} ${y.toFixed(1)} `; }
      const cols = ['#ff4d5e','#ffd166','#ffe39a','#ff4d5e','#ffd166','#ffe39a','#ff4d5e','#ffd166','#ffe39a'];
      let bulbs = ''; for (let i = 0; i < 9; i++) { const t = 0.06 + i*0.105; const [x, y] = wireP(t); const c = cols[i]; const rot = (i % 2 ? 14 : -14);
        bulbs += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})"><circle cx="0" cy="9" r="9" fill="${c}" opacity=".28"/><rect x="-2.2" y="0" width="4.4" height="4" rx="1" fill="#3b3b3b"/><ellipse cx="0" cy="9" rx="3.6" ry="5.4" fill="${c}"/><ellipse cx="-1.2" cy="7.4" rx="1" ry="1.8" fill="#fff" opacity=".7"/></g>`; }
      const bell = (x, y, r, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><circle r="${r}" fill="url(#jgold)" stroke="#8a6420" stroke-width=".6"/><path d="M${-r} ${-r*0.05} Q0 ${r*0.28} ${r} ${-r*0.05}" stroke="#a87c2a" stroke-width="1.2" fill="none"/><path d="M${-r} ${-r*0.12} Q0 ${r*0.2} ${r} ${-r*0.12}" stroke="#fff0b8" stroke-width=".8" fill="none" opacity=".8"/><line x1="${-r*0.42}" y1="${r*0.55}" x2="${r*0.42}" y2="${r*0.55}" stroke="#4a320b" stroke-width="${r*0.14}" stroke-linecap="round"/><circle cx="${-r*0.45}" cy="${r*0.55}" r="${r*0.16}" fill="#4a320b"/><circle cx="${r*0.45}" cy="${r*0.55}" r="${r*0.16}" fill="#4a320b"/><ellipse cx="${-r*0.38}" cy="${-r*0.45}" rx="${r*0.3}" ry="${r*0.18}" fill="#fff" opacity=".65"/><rect x="${-r*0.22}" y="${-r-3}" width="${r*0.44}" height="5" rx="2" fill="#b8913c"/></g>`;
      const leaf = (x, y, rot) => `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 0 q6 -6 4 -12 q5 1 6 -4 q4 3 8 0 q-1 5 4 7 q-5 3 -3 9 q-6 -2 -9 3 q-3 -5 -10 1Z" fill="#245a31" stroke="#173d22" stroke-width=".6"/>`;
      const deco = `<svg width="${w}" height="96" viewBox="0 0 ${w} 96" style="position:absolute;left:0;top:0;pointer-events:none;display:block;z-index:2"><defs><radialGradient id="jgold" cx=".35" cy=".3"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#dcb24f"/><stop offset="1" stop-color="#8a6420"/></radialGradient></defs>
        <path d="${wire}" stroke="#7a6652" stroke-width="1.3" fill="none"/>${bulbs}
        <line x1="${w-46}" y1="0" x2="${w-46}" y2="28" stroke="#8e1b2c" stroke-width="2"/>
        ${leaf(w-66, 34, -20)}${leaf(w-30, 30, 200)}
        ${bell(w-58, 50, 12, -18)}${bell(w-34, 52, 12, 16)}
        <path d="M${w-46} 31 l-7 15 l3 -1 l1 3 Z M${w-46} 31 l7 15 l-3 -1 l-1 3 Z" fill="#a30d25"/><ellipse cx="${w-54}" cy="27" rx="9" ry="5.5" transform="rotate(-20 ${w-54} 27)" fill="#c8102e" stroke="#8e0c20" stroke-width=".8"/><ellipse cx="${w-38}" cy="27" rx="9" ry="5.5" transform="rotate(20 ${w-38} 27)" fill="#c8102e" stroke="#8e0c20" stroke-width=".8"/><circle cx="${w-46}" cy="30" r="3.6" fill="#a30d25"/>
        <circle cx="${w-48}" cy="38" r="2.6" fill="#d4142e"/><circle cx="${w-43}" cy="39" r="2.6" fill="#b8102a"/></svg>`;
      catCard.insertAdjacentHTML('beforeend', deco); }
        const sub = h.nextElementSibling; if (sub) { sub.style.color = '#c9a98f'; }
    for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e);
      if (/rgb\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255|154, 163, 255)\)/.test(cs.color)) e.style.color = '#e8c170';
      if (/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255|154, 163, 255)/.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255|154, 163, 255)/g, 'rgba(90, 15, 28'); }
    for (const e of document.querySelectorAll('main *')) { if (e.children.length === 0 && /^\s*Left\s*$/.test(e.textContent)) { for (const k of e.parentElement.querySelectorAll('*')) k.style.color = '#8e1b2c'; } }
  }, scene);
  await p.waitForTimeout(400);
  // Snow cap with icicles on the top edge of chosen cards, from the middle to the right corner.
  // Never covers text: snow and icicles stop above the first text in that part of the card.
  await p.evaluate(({ targets, dark }) => {
    const pick = (re0) => { const any = re0[0] === '!'; const rx = new RegExp(any ? re0.slice(1) : re0); const all = [...document.querySelectorAll('main *')].filter(e => e.offsetParent && (!any || e.getBoundingClientRect().width > 250) && (any || /bg-card/.test(String(e.className))) && /rounded/.test(String(e.className)) && rx.test(e.textContent.trim()));
      all.sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height); return all[0]; };
    const col = dark ? { a: '#f4f6f9', b: '#e6ecf2', c: '#c4d0dc', st: '#aebccb', sh: 'rgba(0,0,0,.45)' } : { a: '#ffffff', b: '#f7fafc', c: '#dfe8f0', st: '#b9c8d6', sh: 'rgba(60,90,120,.28)' };
    targets.forEach((re, i) => { const card = pick(re); if (!card) { console.log('NO CARD', re); return; }
      const cr = card.getBoundingClientRect(); const W = Math.round(cr.width); const X0 = Math.round(W * 0.5);
      let textTop = 60; for (const e of card.querySelectorAll('*')) { if (!e.offsetParent || e.children.length || !e.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(e); const r = rg.getBoundingClientRect(); if (r.right > cr.left + X0 - 6 && r.width) textTop = Math.min(textTop, r.top - cr.top); }
      for (const e of card.querySelectorAll('svg, button')) { if (e.closest('[data-snow]')) continue; const r = e.getBoundingClientRect(); if (r.width && r.right > cr.left + X0 - 6 && r.top - cr.top > 0) textTop = Math.min(textTop, r.top - cr.top); }
      const maxDrop = Math.max(6, textTop - 3); const E = 14;
      let q = 11 + i * 17; const r = () => { q = (q * 16807) % 2147483647; return (q - 1) / 2147483646; };
      let x = X0 + 18, top = `M${X0} ${E + 1} Q${X0 + 8} ${E - 3} ${X0 + 18} ${E - 5}`;
      while (x < W - 30) { const nx = Math.min(W - 14, x + 20 + r() * 26); const h = 8 + r() * 8; top += ` Q${((x + nx) / 2).toFixed(1)} ${(E - 6 - h).toFixed(1)} ${nx.toFixed(1)} ${(E - 6 - r() * 2).toFixed(1)}`; x = nx; }
      const edge = Math.min(E + 14, E + maxDrop); top += ` Q${W - 5} ${E - 2} ${W - 7} ${edge}`;
      const dipMax = Math.max(0, (maxDrop - 2) / 1.6);
      let bot = ` Q${W - 9} ${E + Math.min(6, maxDrop)} ${W - 18} ${E + Math.min(4, maxDrop)}`; let bx = W - 18; const drips = [];
      while (bx > X0 + 26) { const nx = Math.max(X0 + 18, bx - (18 + r() * 30)); const dip = Math.min(dipMax, r() < 0.45 ? 4 + r() * 6 : 1 + r() * 2); bot += ` Q${((bx + nx) / 2).toFixed(1)} ${(E + 2 + dip * 1.6).toFixed(1)} ${nx.toFixed(1)} ${(E + 2 + Math.min(r(), dipMax)).toFixed(1)}`; if (dip > 4 && r() < 0.7) drips.push((bx + nx) / 2); bx = nx; }
      bot += ` Q${X0 + 8} ${E + 3} ${X0} ${E + 1}Z`;
      let ice = ''; const iceMax = maxDrop - 6; const n = iceMax >= 5 ? 2 + Math.floor(r() * 2) : 0;
      for (let k = 0; k < n; k++) { const cx = drips.length ? drips[Math.floor(r() * drips.length)] + (r() - 0.5) * 8 : X0 + 30 + r() * (W - X0 - 60); const L = Math.min(iceMax, 6 + r() * 9), w = 2.2 + r() * 1.6, y0 = E + 6;
        ice += `<path d="M${(cx - w).toFixed(1)} ${y0} Q${(cx - w * 0.4).toFixed(1)} ${(y0 + L * 0.6).toFixed(1)} ${cx.toFixed(1)} ${(y0 + L).toFixed(1)} Q${(cx + w * 0.4).toFixed(1)} ${(y0 + L * 0.6).toFixed(1)} ${(cx + w).toFixed(1)} ${y0}Z" fill="url(#icg${i})" stroke="#c4d3e1" stroke-width=".5"/><path d="M${(cx - w * 0.35).toFixed(1)} ${y0 + 1} L${(cx - 0.2).toFixed(1)} ${(y0 + L * 0.8).toFixed(1)}" stroke="#fff" stroke-width=".7" opacity=".9"/>`; }
      let spk = ''; for (let k = 0; k < 10; k++) spk += `<circle cx="${(X0 + 10 + r() * (W - X0 - 20)).toFixed(1)}" cy="${(E - 9 + r() * 8).toFixed(1)}" r=".7" fill="#fff"/>`;
      const svg = `<svg data-snow width="${W}" height="${E + 40}" viewBox="0 0 ${W} ${E + 40}" style="position:absolute;left:0;top:-${E}px;pointer-events:none;z-index:4;overflow:visible;filter:drop-shadow(0 2px 3px ${col.sh})"><defs><linearGradient id="sng${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col.a}"/><stop offset=".55" stop-color="${col.b}"/><stop offset="1" stop-color="${col.c}"/></linearGradient><linearGradient id="icg${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#cfe3f4" stop-opacity=".55"/></linearGradient></defs>${ice}<path d="${top}${bot}" fill="url(#sng${i})" stroke="${col.st}" stroke-width=".8"/><path d="${top}" fill="none" stroke="#ffffff" stroke-width="1.4" opacity=".9"/>${spk}</svg>`;
      if (getComputedStyle(card).position === 'static') card.style.position = 'relative'; card.style.overflow = 'visible';
      let pp = card.parentElement; for (let k = 0; k < 4 && pp; k++) { if (getComputedStyle(pp).overflow !== 'visible' && pp.tagName !== 'MAIN') pp.style.overflow = 'visible'; pp = pp.parentElement; }
      card.insertAdjacentHTML('beforeend', svg); console.log('cap', re, 'textTop', Math.round(textTop)); });
  }, { targets: ['!^US Dollar', '^Today, \\d+ \\w+', '^Days left'], dark: true });
  await p.screenshot({ path: 'xmas-dark-1.png' });
  await p.evaluate(() => window.scrollTo(0, 560)); await p.waitForTimeout(300);
  await p.screenshot({ path: 'xmas-dark-2.png' });
  await b.close();
})();
