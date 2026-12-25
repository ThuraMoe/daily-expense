// Christmas theme Login page mockup: opens /login on the test server (signed out) and draws the theme over it.
// Light by default; run with DARK=1 for dark. Saves xlog-1.png (light) or xlogd-1.png (dark).
// Needs: npm run test:server (port 5199), Playwright, and the Fluent Emoji icon set:
//   npm pack @iconify-json/fluent-emoji-flat && tar xzf iconify-json-fluent-emoji-flat-*.tgz
//   FLUENT_ICONS=$PWD/package/icons.json DARK=1 node .ai-rules/design/themes/christmas/mockup-login.cjs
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
let spark='';for(let i=0;i<26;i++){const x=200+R()*190,y=R()*150;spark+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.8+R()*2.2).toFixed(1)}" fill="#f3d48a" opacity="${(0.3+R()*0.5).toFixed(2)}"/>`}

const bellOne=(rot)=>`<g transform="rotate(${rot})"><path d="M-3 -26 Q-15 -24 -16 -8 Q-17 6 -24 12 Q-26 15 -22 16 L22 16 Q26 15 24 12 Q17 6 16 -8 Q15 -24 3 -26Z" fill="url(#bellg)" stroke="#7a5617" stroke-width=".8"/><path d="M-18 6 Q0 10 18 6" stroke="#fff0b8" stroke-width="1.4" fill="none" opacity=".75"/><path d="M-19.5 9.5 Q0 13.5 19.5 9.5" stroke="#8a6420" stroke-width="1" fill="none"/><ellipse cx="0" cy="16" rx="22.5" ry="4" fill="#6e4d12"/><circle cx="0" cy="20" r="4.5" fill="url(#bellg)" stroke="#7a5617" stroke-width=".6"/><path d="M-9 -20 Q-13 -6 -14 4" stroke="#fff4c8" stroke-width="2.2" fill="none" opacity=".55" stroke-linecap="round"/></g>`;
const hollyLeaf=(x,y,rot,c)=>`<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 0 q5 -4 4 -10 q5 1 6 -4 q4 3 8 0 q-1 5 4 7 q-5 3 -3 9 q-6 -2 -9 3 q-3 -5 -10 -5Z" fill="${c}" stroke="#173d22" stroke-width=".6"/>`;
const bowArt=()=>`<g><path d="M0 0 C-20 -18 -38 -6 -30 6 C-24 14 -10 8 0 0Z" fill="url(#ribbon)" stroke="#7d0a1c" stroke-width=".8"/><path d="M0 0 C20 -18 38 -6 30 6 C24 14 10 8 0 0Z" fill="url(#ribbon)" stroke="#7d0a1c" stroke-width=".8"/><path d="M-2 2 L-14 30 L-8 27 L-5 33 L3 4Z" fill="#b3122a"/><path d="M2 2 L14 30 L8 27 L5 33 L-3 4Z" fill="#c8162f"/><ellipse cx="0" cy="1" rx="6" ry="5" fill="#a30d25"/></g>`;
const bellsArt=()=>`<defs><linearGradient id="bellg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset=".45" stop-color="#d8a640"/><stop offset="1" stop-color="#8a5c14"/></linearGradient><linearGradient id="ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4a5c"/><stop offset="1" stop-color="#a30d25"/></linearGradient></defs>
 ${hollyLeaf(-30,14,-30,'#245a31')}${hollyLeaf(14,4,20,'#2d6a3a')}${hollyLeaf(-8,6,-80,'#1f4d2b')}
 <g transform="translate(-14 42) scale(.82)">${bellOne(18)}</g><g transform="translate(14 44) scale(.82)">${bellOne(-16)}</g>
 <circle cx="-6" cy="16" r="3.2" fill="url(#berry)"/><circle cx="1" cy="13" r="3.2" fill="url(#berry)"/><circle cx="6" cy="18" r="3.2" fill="url(#berry)"/>
 <g transform="translate(0 18) scale(.7)">${bowArt()}</g>`;
let left='';for(const [x,y,a,l] of [[-10,-8,30,52],[-8,14,8,40]])left+=branch(x,y,a,l,0.75);
let right='';for(const [x,y,a,l] of [[400,-8,150,96],[402,30,172,70],[340,-12,110,56],[404,64,190,40],[290,-14,96,30]])right+=branch(x,y,a,l,0.9);
let spark2='';for(let i=0;i<18;i++){const x=120+R()*270,y=R()*70;spark2+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.8+R()*2).toFixed(1)}" fill="#f3d48a" opacity="${(0.3+R()*0.5).toFixed(2)}"/>`}
const scene = `<svg width="100%" height="150" viewBox="0 0 390 150" preserveAspectRatio="xMidYMin slice" style="display:block">
<defs><linearGradient id="cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6efe2"/><stop offset=".6" stop-color="#f8f3ea"/><stop offset="1" stop-color="#faf7f1"/></linearGradient>
<radialGradient id="gold" cx=".35" cy=".3"><stop offset="0" stop-color="#fff1c2"/><stop offset=".45" stop-color="#d9b35a"/><stop offset="1" stop-color="#8a6420"/></radialGradient>
<radialGradient id="red" cx=".35" cy=".3"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".45" stop-color="#b3182d"/><stop offset="1" stop-color="#5a0812"/></radialGradient>
<radialGradient id="berry" cx=".35" cy=".3"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#a3111f"/></radialGradient></defs>
<rect width="390" height="150" fill="url(#cream)"/>
${spark2}${right}${left}
${berries(330,26)}${berries(372,58)}${berries(14,22)}
${bauble(146,0,26,7,'red')}${bauble(272,0,20,6,'gold')}
<g transform="translate(206 4)">${bellsArt(1)}</g>
<g transform="translate(18 10) scale(.55)">${bowArt()}</g>
</svg>`;

const garland=(()=>{const W=358,H=64;let o='';for(let x=-10;x<W+20;x+=17){o+=branch(x,34,-160+R()*30,30+R()*10,0.8);o+=branch(x+8,32,-20+R()*30,30+R()*10,0.8);}
 let extra='';for(const x of [40,128,214,300]){extra+=berries(x,30)}
 for(const [x,k] of [[86,'gold'],[172,'red'],[258,'gold']]){extra+=`<circle cx="${x}" cy="40" r="7" fill="url(#${k})"/><rect x="${x-2.5}" y="31" width="5" height="3" rx="1" fill="#b8913c"/><ellipse cx="${x-2.4}" cy="37.6" rx="2" ry="1.3" fill="#fff" opacity=".6"/>`}
 return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;bottom:0;pointer-events:none;display:block"><defs><radialGradient id="gold" cx=".35" cy=".3"><stop offset="0" stop-color="#fff1c2"/><stop offset=".45" stop-color="#d9b35a"/><stop offset="1" stop-color="#8a6420"/></radialGradient><radialGradient id="red" cx=".35" cy=".3"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".45" stop-color="#b3182d"/><stop offset="1" stop-color="#5a0812"/></radialGradient><radialGradient id="berry" cx=".35" cy=".3"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#a3111f"/></radialGradient></defs>${o}${extra}</svg>`;})();
const swag=(()=>{const W=358,H=70;let o='',beads='',bows='',balls='';
 const pts=[0,W/2,W]; const yTop=10, sag=30;
 const q=(x0,x1,t)=>{const xm=(x0+x1)/2;const x=(1-t)*(1-t)*x0+2*(1-t)*t*xm+t*t*x1;const y=(1-t)*(1-t)*yTop+2*(1-t)*t*(yTop+sag*2)+t*t*yTop;return [x,y];};
 for(let s=0;s<2;s++){const x0=pts[s],x1=pts[s+1];
  for(let t=0.02;t<0.98;t+=0.045){const [x,y]=q(x0,x1,t);const [x2,y2]=q(x0,x1,Math.min(1,t+0.04));const ang=Math.atan2(y2-y,x2-x)*180/Math.PI;
   o+=branch(x,y,ang-35+R()*25,14+R()*6,0.5);o+=branch(x,y,ang+180+35-R()*25,10+R()*5,0.45);}
  let d='';for(let t=0;t<=1.001;t+=0.05){const [x,y]=q(x0,x1,t);d+=(t===0?'M':'L')+x.toFixed(1)+' '+(y+5).toFixed(1)+' ';}
  beads+=`<path d="${d}" stroke="#c9a24a" stroke-width=".8" fill="none"/>`;
  for(let t=0.06;t<0.96;t+=0.065){const [x,y]=q(x0,x1,t);beads+=`<circle cx="${x.toFixed(1)}" cy="${(y+5).toFixed(1)}" r="1.9" fill="url(#gold)"/>`;}
  const [bx,by]=q(x0,x1,0.5); const kind=s?'gold':'red'; balls+=`<line x1="${bx}" y1="${by+4}" x2="${bx}" y2="${by+12}" stroke="#c9a24a" stroke-width=".8"/><rect x="${bx-2.5}" y="${by+11}" width="5" height="3" rx="1" fill="#b8913c"/><circle cx="${bx}" cy="${by+20}" r="7" fill="url(#${kind})"/><ellipse cx="${bx-2.4}" cy="${by+17.6}" rx="2" ry="1.3" fill="#fff" opacity=".7"/>`;}
 for(const x of [14,W/2,W-14]) bows+=`<g transform="translate(${x} ${yTop+2}) scale(.42)">${bowArt()}</g>${berries(x+(x>W/2?-10:10),yTop+10)}`;
 return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;bottom:0;pointer-events:none;display:block"><defs><radialGradient id="gold" cx=".35" cy=".3"><stop offset="0" stop-color="#fff1c2"/><stop offset=".45" stop-color="#d9b35a"/><stop offset="1" stop-color="#8a6420"/></radialGradient><radialGradient id="red" cx=".35" cy=".3"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".45" stop-color="#b3182d"/><stop offset="1" stop-color="#5a0812"/></radialGradient><radialGradient id="berry" cx=".35" cy=".3"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#a3111f"/></radialGradient><linearGradient id="ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8434f"/><stop offset="1" stop-color="#9a0f22"/></linearGradient></defs>${o}${beads}${balls}${bows}</svg>`;})();
const santaHat = `<svg width="46" height="40" viewBox="0 0 46 40" style="position:absolute;left:-12px;top:-20px;transform:rotate(-24deg);pointer-events:none;z-index:3"><defs><linearGradient id="hatr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8434f"/><stop offset="1" stop-color="#9a0f22"/></linearGradient></defs><path d="M6 30 Q10 10 26 6 Q38 4 42 16 Q36 12 32 16 Q30 24 36 30Z" fill="url(#hatr)"/><circle cx="42" cy="18" r="4.6" fill="#fff" stroke="#e4e4e4" stroke-width=".6"/><rect x="2" y="27" width="38" height="10" rx="5" fill="#fff" stroke="#e4e4e4" stroke-width=".6"/></svg>`;
const DARK = !!process.env.DARK;
const T = DARK ? { page: '#120a0c', main: '#b8243a', text: '#f7e9d6', soft: '#2a1b1f' } : { page: '#faf7f1', main: '#8e1b2c', text: '#3a0f17', soft: '#f1ebe0' };
const panelScene = `<svg width="390" height="130" viewBox="0 0 390 120" style="position:absolute;left:0;top:0;pointer-events:none;z-index:0">
<defs><radialGradient id="gold" cx=".35" cy=".3"><stop offset="0" stop-color="#fff1c2"/><stop offset=".45" stop-color="#d9b35a"/><stop offset="1" stop-color="#8a6420"/></radialGradient>
<radialGradient id="red" cx=".35" cy=".3"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".45" stop-color="#b3182d"/><stop offset="1" stop-color="#5a0812"/></radialGradient>
<radialGradient id="berry" cx=".35" cy=".3"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#a3111f"/></radialGradient></defs>
${spark2}${right}${berries(372,58)}${berries(338,20)}
${bauble(300,0,22,5.5,'red')}${bauble(196,0,16,5,'gold')}
<g transform="translate(250 1) scale(.6)">${bellsArt(1)}</g></svg>`;
// Snowy ground with trees, gifts and a snowman for the empty space above the button.
const groundScene = (W, H) => { const g = DARK ? ['#d3dbe5', '#8f9cad', '#7d8b9d'] : ['#ffffff', '#e6edf4', '#c9d6e2'];
  const y0 = H - 46;
  const hill = `M0 ${H} L0 ${y0 + 18} Q${W * 0.18} ${y0 - 6} ${W * 0.4} ${y0 + 10} Q${W * 0.62} ${y0 + 22} ${W * 0.8} ${y0 + 2} Q${W * 0.92} ${y0 - 8} ${W} ${y0 + 8} L${W} ${H}Z`;
  const hill2 = `M0 ${H} L0 ${y0 + 34} Q${W * 0.3} ${y0 + 20} ${W * 0.55} ${y0 + 32} Q${W * 0.8} ${y0 + 42} ${W} ${y0 + 28} L${W} ${H}Z`;
  const item = (n, x, s, yOff = 0) => ic(n, x, y0 + 14 - s + yOff, s);
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;bottom:0;pointer-events:none;overflow:visible">
  <defs><linearGradient id="hillg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset="1" stop-color="${g[1]}"/></linearGradient>
  <filter id="hsh" x="-10%" y="-30%" width="120%" height="160%"><feDropShadow dx="0" dy="-1" stdDeviation="2" flood-color="${DARK ? '#000' : '#7f97ad'}" flood-opacity="${DARK ? '.5' : '.25'}"/></filter></defs>
  <path d="${hill}" fill="url(#hillg)" stroke="${g[2]}" stroke-width=".8" filter="url(#hsh)"/>
  ${item('evergreen-tree', 8, 54, 4)}${item('christmas-tree', 44, 84, 6)}${item('evergreen-tree', 116, 40, 8)}${item('wrapped-gift', 74, 28, 14)}${item('wrapped-gift', 100, 22, 16)}
  ${item('snowman', W * 0.5 - 18, 44, 14)}
  ${item('evergreen-tree', W - 150, 38, 4)}${item('christmas-tree', W - 116, 70, 0)}${item('evergreen-tree', W - 52, 58, -2)}${item('wrapped-gift', W - 74, 24, 12)}
  <path d="${hill2}" fill="url(#hillg)" stroke="${g[2]}" stroke-width=".6" opacity=".95"/>
  </svg>`; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: DARK ? 'dark' : 'light' });
  const p = await c.newPage(); p.on('console', m => console.log(m.text()));
  await p.addInitScript(() => { window.__loggedOut = true; });
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199/login'); await p.waitForTimeout(3000);
  await p.addStyleTag({ content: (DARK ? '.dark' : ':root') + `{--money-gradient:linear-gradient(140deg,#b3243a 0%,#8e1b2c 50%,#5a0f1c 100%);--money-behind-1:#6e1422;--money-behind-2:#470b15;--login-glow-a:${DARK ? '#3a1a20' : '#f3e2c4'};--login-glow-b:${DARK ? '#24301f' : '#f4dfe2'};--panel:${T.page};}` });
  await p.evaluate(({ panelScene, T, DARK, santaHat }) => {
    const h = document.querySelector('h1'); const P = h.parentElement; P.id = 'fxP'; P.style.position = 'relative';
    const sc = document.createElement('div'); sc.innerHTML = panelScene; P.prepend(sc.firstElementChild);
    for (const ch of P.children) if (ch.tagName !== 'svg') { ch.style.position = ch.style.position || 'relative'; ch.style.zIndex = '1'; }
    h.style.color = T.text;
    // Santa hat on the app icon.
    const img = P.querySelector('img'); const w = document.createElement('span'); w.style.cssText = 'position:relative;display:inline-block;width:48px;height:48px;flex:none;z-index:2'; img.replaceWith(w); w.appendChild(img); w.insertAdjacentHTML('beforeend', santaHat);
    // Front money card: gold inner line.
    const card = [...P.querySelectorAll('div')].find(e => /bg-money\b/.test(String(e.className)) && !/behind/.test(String(e.className)));
    card.style.boxShadow = '0 18px 34px -16px rgba(90,15,28,.6)'; card.insertAdjacentHTML('afterbegin', '<div style="position:absolute;inset:7px;border:1px solid rgba(233,200,128,.6);border-radius:22px;pointer-events:none"></div>'); card.style.position = 'absolute';
    const btn = [...P.querySelectorAll('button')].find(e => /Continue with Google/.test(e.textContent)); btn.style.background = T.main; btn.style.color = '#fff'; btn.style.boxShadow = '0 12px 26px -12px rgba(90,15,28,.6)';
    // Ground scene in the free space between the text and the button (never over them).
    const sub = P.querySelector('p'); const free = btn.getBoundingClientRect().top - sub.getBoundingClientRect().bottom; const pr = P.getBoundingClientRect();
    const H = Math.min(150, free - 30); const hostTop = btn.getBoundingClientRect().top - pr.top - 22 - H;
    window.__ground = { top: hostTop, H, free, W: pr.width };
  }, { panelScene, T, DARK, santaHat });
  { const gr = await p.evaluate(() => window.__ground); console.log('ground', JSON.stringify(gr));
    await p.evaluate(({ gr, html }) => { const P = document.getElementById('fxP'); const host = document.createElement('div'); host.style.cssText = `position:absolute;left:0;right:0;top:${gr.top}px;height:${gr.H}px;pointer-events:none;z-index:0;-webkit-mask-image:linear-gradient(to bottom,#000 78%,transparent);mask-image:linear-gradient(to bottom,#000 78%,transparent)`; host.innerHTML = html; P.appendChild(host); }, { gr, html: groundScene(gr.W, gr.H) }); }
  await p.waitForTimeout(300);
  // Snow cap with icicles on the top edge of chosen cards, from the middle to the right corner.
  // Never covers text: snow and icicles stop above the first text in that part of the card.
  await p.evaluate(({ targets, dark }) => {
    const pick = (re0) => { const any = re0[0] === '!'; const rx = new RegExp(any ? re0.slice(1) : re0); const all = [...document.querySelectorAll('#fxP *')].filter(e => e.offsetParent && (!any || e.getBoundingClientRect().width > 250) && (any || /bg-card/.test(String(e.className))) && /rounded/.test(String(e.className)) && rx.test(e.textContent.trim()));
      all.sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height); return all[0]; };
    const col = dark ? { a: '#f4f6f9', b: '#e6ecf2', c: '#c4d0dc', st: '#aebccb', sh: 'rgba(0,0,0,.45)' } : { a: '#ffffff', b: '#f7fafc', c: '#dfe8f0', st: '#b9c8d6', sh: 'rgba(60,90,120,.28)' };
    targets.forEach((re1, i) => { const LEFT = re1.startsWith('L|'); const re = LEFT ? re1.slice(2) : re1; const card = pick(re); if (!card) { console.log('NO CARD', re); return; }
      const cr = card.getBoundingClientRect(); const W = Math.round(cr.width); const X0 = Math.round(W * 0.5);
      let textTop = 60; { const tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT); let tn; while ((tn = tw.nextNode())) { if (!tn.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(tn); const r = rg.getBoundingClientRect(); if ((LEFT ? r.left < cr.left + X0 + 6 : r.right > cr.left + X0 - 6) && r.width) textTop = Math.min(textTop, r.top - cr.top); } }
      for (const e of card.querySelectorAll('svg, button, input')) { if (e.closest('[data-snow]')) continue; const r = e.getBoundingClientRect(); if (r.width && (LEFT ? r.left < cr.left + X0 + 6 : r.right > cr.left + X0 - 6) && r.top - cr.top > 0) textTop = Math.min(textTop, r.top - cr.top); }
      const maxDrop = Math.max(6, textTop - 3); const E = 14;
      // Room above the card: the snow mounds never reach text or controls above it.
      const xa = LEFT ? cr.left : cr.left + X0, xb = LEFT ? cr.left + X0 : cr.right; let above = -1e9;
      const twA = document.createTreeWalker(card.closest('[role=dialog], [aria-label="Add income"]') || document.body, NodeFilter.SHOW_TEXT); let tA; const rects = [];
      while ((tA = twA.nextNode())) { if (!tA.textContent.trim() || card.contains(tA)) continue; const rg = document.createRange(); rg.selectNodeContents(tA); rects.push(rg.getBoundingClientRect()); }
      for (const e of (card.closest('[aria-label="Add income"]') || document).querySelectorAll('button, input')) if (!card.contains(e) && e !== card) rects.push(e.getBoundingClientRect());
      for (const q2 of rects) if (q2.width && q2.right > xa && q2.left < xb && q2.bottom <= cr.top + 1 && q2.bottom > cr.top - 40) above = Math.max(above, q2.bottom);
      const hMax = Math.max(2, Math.min(16, cr.top - above - 9));
      let q = 11 + i * 17; const r = () => { q = (q * 16807) % 2147483647; return (q - 1) / 2147483646; };
      let x = X0 + 18, top = `M${X0} ${E + 1} Q${X0 + 8} ${E - 3} ${X0 + 18} ${E - 5}`;
      while (x < W - 30) { const nx = Math.min(W - 14, x + 20 + r() * 26); const h = Math.min(8 + r() * 8, hMax); top += ` Q${((x + nx) / 2).toFixed(1)} ${(E - 6 - h).toFixed(1)} ${nx.toFixed(1)} ${(E - 6 - r() * 2).toFixed(1)}`; x = nx; }
      const edge = Math.min(E + 14, E + maxDrop); top += ` Q${W - 5} ${E - 2} ${W - 7} ${edge}`;
      const dipMax = Math.max(0, (maxDrop - 2) / 1.6);
      let bot = ` Q${W - 9} ${E + Math.min(6, maxDrop)} ${W - 18} ${E + Math.min(4, maxDrop)}`; let bx = W - 18; const drips = [];
      while (bx > X0 + 26) { const nx = Math.max(X0 + 18, bx - (18 + r() * 30)); const dip = Math.min(dipMax, r() < 0.45 ? 4 + r() * 6 : 1 + r() * 2); bot += ` Q${((bx + nx) / 2).toFixed(1)} ${(E + 2 + dip * 1.6).toFixed(1)} ${nx.toFixed(1)} ${(E + 2 + Math.min(r(), dipMax)).toFixed(1)}`; if (dip > 4 && r() < 0.7) drips.push((bx + nx) / 2); bx = nx; }
      bot += ` Q${X0 + 8} ${E + 3} ${X0} ${E + 1}Z`;
      let ice = ''; const iceMax = maxDrop - 6; const n = iceMax >= 5 ? 2 + Math.floor(r() * 2) : 0;
      for (let k = 0; k < n; k++) { const cx = drips.length ? drips[Math.floor(r() * drips.length)] + (r() - 0.5) * 8 : X0 + 30 + r() * (W - X0 - 60); const L = Math.min(iceMax, 6 + r() * 9), w = 2.2 + r() * 1.6, y0 = E + 6;
        ice += `<path d="M${(cx - w).toFixed(1)} ${y0} Q${(cx - w * 0.4).toFixed(1)} ${(y0 + L * 0.6).toFixed(1)} ${cx.toFixed(1)} ${(y0 + L).toFixed(1)} Q${(cx + w * 0.4).toFixed(1)} ${(y0 + L * 0.6).toFixed(1)} ${(cx + w).toFixed(1)} ${y0}Z" fill="url(#icg${i})" stroke="#c4d3e1" stroke-width=".5"/><path d="M${(cx - w * 0.35).toFixed(1)} ${y0 + 1} L${(cx - 0.2).toFixed(1)} ${(y0 + L * 0.8).toFixed(1)}" stroke="#fff" stroke-width=".7" opacity=".9"/>`; }
      let spk = ''; for (let k = 0; k < 10; k++) spk += `<circle cx="${(X0 + 10 + r() * (W - X0 - 20)).toFixed(1)}" cy="${(E - 9 + r() * 8).toFixed(1)}" r=".7" fill="#fff"/>`;
      const svg = `<svg data-snow width="${W}" height="${E + 40}" viewBox="0 0 ${W} ${E + 40}" style="position:absolute;left:0;top:-${E}px;pointer-events:none;z-index:4;${LEFT ? 'transform:scaleX(-1);' : ''}overflow:visible;filter:drop-shadow(0 2px 3px ${col.sh})"><defs><linearGradient id="sng${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col.a}"/><stop offset=".55" stop-color="${col.b}"/><stop offset="1" stop-color="${col.c}"/></linearGradient><linearGradient id="icg${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#cfe3f4" stop-opacity=".55"/></linearGradient></defs>${ice}<path d="${top}${bot}" fill="url(#sng${i})" stroke="${col.st}" stroke-width=".8"/><path d="${top}" fill="none" stroke="#ffffff" stroke-width="1.4" opacity=".9"/>${spk}</svg>`;
      if (getComputedStyle(card).position === 'static') card.style.position = 'relative'; card.style.overflow = 'visible';
      let pp = card.parentElement; for (let k = 0; k < 4 && pp; k++) { if (getComputedStyle(pp).overflow !== 'visible' && !pp.hasAttribute('aria-label')) pp.style.overflow = 'visible'; pp = pp.parentElement; }
      card.insertAdjacentHTML('beforeend', svg); console.log('cap', re, 'textTop', Math.round(textTop)); });
  }, { targets: ['!^Today\\$8\\.004 things logged$', 'L|!^Continue with Google$'], dark: DARK });
  // Snowflakes in the free space only: never on text, buttons, inputs or cards.
  await p.evaluate((DARK) => {
    const P = document.getElementById('fxP'); const pr = P.getBoundingClientRect();
    const obs = [...P.querySelectorAll('button, input, svg, h2, [class*="rounded"]')].filter(e => e.offsetParent || e.tagName === 'svg').map(e => e.getBoundingClientRect()).filter(r => r.width && r.width < 400);
    for (const e of P.querySelectorAll('*')) { if (e.children.length || !e.textContent.trim() || !e.offsetParent) continue; const rg = document.createRange(); rg.selectNodeContents(e); obs.push(rg.getBoundingClientRect()); }
    let q = 29; const r = () => { q = (q * 16807) % 2147483647; return (q - 1) / 2147483646; };
    const col = DARK ? '#9fb3c8' : '#a7bacd';
    const flake = (sz, o, rot) => `<svg width="${sz}" height="${sz}" viewBox="-10 -10 20 20" style="display:block;opacity:${o};transform:rotate(${rot}deg)"><g stroke="${col}" stroke-width="1.4" stroke-linecap="round" fill="none">${[0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a})"><line x1="0" y1="0" x2="0" y2="-8.5"/><line x1="0" y1="-5" x2="-2.6" y2="-7.4"/><line x1="0" y1="-5" x2="2.6" y2="-7.4"/></g>`).join('')}</g><circle r="1.4" fill="${col}"/></svg>`;
    const placed = []; let n = 0;
    for (let t = 0; t < 800 && n < 30; t++) { const sz = 7 + r() * 7; const x = 8 + r() * (pr.width - 16 - sz), y = 130 + r() * (pr.height - 230);
      const box = { l: x - 6, t: y - 6, r: x + sz + 6, b: y + sz + 6 };
      if (obs.some(o => !(box.r < o.left - pr.left || box.l > o.right - pr.left || box.b < o.top - pr.top || box.t > o.bottom - pr.top))) continue;
      if (placed.some(o => Math.hypot(o.x - x, o.y - y) < 28)) continue;
      placed.push({ x, y }); n++;
      const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x}px;top:${y + P.scrollTop}px;pointer-events:none;z-index:0`; d.innerHTML = flake(sz, (0.45 + r() * 0.45).toFixed(2), Math.round(r() * 60)); P.appendChild(d); }
    console.log('flakes', n);
  }, DARK);
  await p.screenshot({ path: DARK ? 'xlogd-1.png' : 'xlog-1.png' });
  await b.close();
})();
