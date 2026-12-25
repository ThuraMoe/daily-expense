// Christmas theme Title page mockup (dark): opens /spending/Groceries/title (every expense of one title) on the
// test server and draws the theme over it. Saves xtid-1.png (top) and xtid-end.png (scrolled to the end).
// Needs: npm run test:server (port 5199), Playwright, and the Fluent Emoji icon set:
//   npm pack @iconify-json/fluent-emoji-flat && tar xzf iconify-json-fluent-emoji-flat-*.tgz
//   FLUENT_ICONS=$PWD/package/icons.json node .ai-rules/design/themes/christmas/mockup-title-dark.cjs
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
<defs><linearGradient id="cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24100f"/><stop offset=".6" stop-color="#170b0c"/><stop offset="1" stop-color="#120a0c"/></linearGradient>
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
const css = `
.dark{--blue:#b8243a;--link:#e8c170;--highlight:#3a1a20;--avatar:#3a1a20;--avatar-foreground:#f0c36d;--page:#120a0c;--panel:#120a0c;--card:#1f1416;--border:#33242a;--soft:#2a1b1f;
 --money-gradient:linear-gradient(140deg,#b3243a 0%,#8e1b2c 50%,#5a0f1c 100%);--money-behind-1:#6e1422;--money-behind-2:#470b15;
 --glow-phone:#120a0c;--glow-main:#120a0c;}
body,#root{background:#120a0c}
#fx-scene{position:absolute;left:0;right:0;top:0;z-index:0;pointer-events:none}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}
.fx-gold{position:absolute;inset:7px;border:1px solid rgba(233,200,128,.6);border-radius:22px;pointer-events:none;z-index:5}
`;
// Snowy hills with snow-covered pine trees, for the very bottom of a page.
const snowHill = (W, H, dark) => {
  const sn = dark ? ['#dde4ec', '#9aa8b8', '#8291a3'] : ['#ffffff', '#e3ebf3', '#c6d3df'];
  const gr = dark ? ['#1f4a2c', '#163a22'] : ['#2f6b3f', '#1f4d2b'];
  let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const tree = (x, base, h) => { const w = h * 0.62; let o = `<rect x="${x - h * 0.045}" y="${base - h * 0.12}" width="${h * 0.09}" height="${h * 0.14}" fill="#5a3b26"/>`;
    const tiers = 4; for (let t = 0; t < tiers; t++) { const top = base - h + t * h * 0.2, bot = base - h * 0.1 - (tiers - 1 - t) * h * 0.13; const tw = w * (0.42 + t * 0.2) / 2;
      let jag = ''; for (let k = 5; k >= 0; k--) { const px = x - tw + k * (2 * tw / 5); jag += ` L${px.toFixed(1)} ${(k % 5 === 0 ? bot : bot + h * 0.035).toFixed(1)}`; if (k) jag += ` L${(px - tw / 5).toFixed(1)} ${bot.toFixed(1)}`; }
      o += `<path d="M${x} ${top}${jag}Z" fill="${t % 2 ? gr[0] : gr[1]}"/>`;
      o += `<path d="M${x} ${top} L${x + tw * 0.55} ${top + (bot - top) * 0.55} Q${x + tw * 0.25} ${top + (bot - top) * 0.62} ${x + tw * 0.05} ${top + (bot - top) * 0.5} Q${x - tw * 0.2} ${top + (bot - top) * 0.66} ${x - tw * 0.6} ${top + (bot - top) * 0.58}Z" fill="${sn[0]}" opacity=".95"/>`; }
    return o; };
  const y0 = H - 40;
  const back = `M0 ${H} L0 ${y0 - 6} Q${W * 0.22} ${y0 - 30} ${W * 0.45} ${y0 - 10} Q${W * 0.7} ${y0 + 6} ${W} ${y0 - 22} L${W} ${H}Z`;
  const front = `M0 ${H} L0 ${y0 + 14} Q${W * 0.3} ${y0 - 4} ${W * 0.58} ${y0 + 12} Q${W * 0.82} ${y0 + 24} ${W} ${y0 + 8} L${W} ${H}Z`;
  let backTrees = '', frontTrees = '';
  for (const [x, h] of [[22, 46], [58, 64], [92, 40], [W - 120, 42], [W - 84, 70], [W - 44, 52], [W * 0.5 + 30, 34]]) backTrees += tree(x, y0 - 6 + r() * 6, h);
  for (const [x, h] of [[132, 30], [W - 160, 28]]) frontTrees += tree(x, y0 + 10, h);
  let flakes = ''; for (let i = 0; i < 26; i++) flakes += `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * (y0 - 10)).toFixed(1)}" r="${(0.8 + r() * 1.6).toFixed(1)}" fill="${dark ? '#dfe6ee' : '#c9d6e2'}" opacity="${(0.5 + r() * 0.4).toFixed(2)}"/>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;overflow:visible">
  <defs><linearGradient id="shg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sn[0]}"/><stop offset="1" stop-color="${sn[1]}"/></linearGradient></defs>
  ${flakes}<path d="${back}" fill="url(#shg)" stroke="${sn[2]}" stroke-width=".8" opacity=".9"/>${backTrees}
  <path d="${front}" fill="url(#shg)" stroke="${sn[2]}" stroke-width=".8"/>${frontTrees}</svg>`;
};
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' });
  const p = await c.newPage(); p.on('console', m => console.log(m.text()));
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199/spending/Groceries/title?name=Groceries&from=2026-12&to=2026-12&cur=USD'); await p.waitForTimeout(3500);
  await p.addStyleTag({ content: css + `.fx-gold{inset:6px;border-radius:20px}` });
  await p.evaluate((s) => { const m = document.querySelector('main'); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = s.scene; m.prepend(d);
    const h = [...document.querySelectorAll('h1')].find(e => /^Groceries$/.test(e.textContent.trim()) && e.offsetParent); if (h) h.style.color = '#f7e9d6';
    const spent = [...document.querySelectorAll('main section')].find(e => e.offsetParent && /^Total spent/.test(e.textContent.trim()));
    if (spent) { spent.style.position = 'relative'; spent.style.backgroundImage = 'var(--money-gradient)'; spent.style.color = '#fff'; spent.style.boxShadow = '0 14px 30px -14px rgba(90,15,28,.55)';
      for (const e of spent.querySelectorAll('*')) { if (e.tagName === 'BUTTON' || e.closest('button')) continue; e.style.color = /times/.test(e.textContent) && e.children.length === 0 ? 'rgba(255,255,255,.82)' : (/^Total spent$/.test(e.textContent.trim()) ? 'rgba(255,255,255,.85)' : '#fff'); }
      const btns = [...spent.querySelectorAll('button')]; if (btns[0]) { btns[0].parentElement.style.background = 'rgba(255,255,255,.16)'; }
      for (const bt of btns) { const sel = /rgb\((1[0-9]|2[0-9]|[0-9]|2[3-5][0-9]), /.test(getComputedStyle(bt).backgroundColor) && getComputedStyle(bt).backgroundColor !== 'rgba(0, 0, 0, 0)'; bt.style.background = sel ? '#fff' : 'transparent'; bt.style.color = sel ? '#8e1b2c' : '#fff'; }
      spent.insertAdjacentHTML('afterbegin', '<div class="fx-gold"></div>'); }
    for (const bt of document.querySelectorAll('main button')) { const t = bt.textContent.trim(); const bg = getComputedStyle(bt).backgroundColor; if ((t === 'By title' || t === 'All') && /rgb\((2[3-5][0-9]), /.test(bg)) { bt.style.background = '#b8243a'; bt.style.color = '#fff'; } }
    const secs = [...document.querySelectorAll('main section, main div, main ul')].filter(e => e.offsetParent && /bg-card/.test(String(e.className)) && /rounded-\[/.test(String(e.className)) && e.getBoundingClientRect().height > 80 && !/^Total spent/.test(e.textContent.trim()) && !/^Day|By title/.test(e.textContent.trim())).filter((e, i, arr) => !arr.some(o => o !== e && o.contains(e)));
    const holly = `<svg width="64" height="40" viewBox="0 0 64 40" style="position:absolute;right:22px;top:-30px;pointer-events:none;z-index:3"><path d="M4 30 q6 -6 4 -14 q6 1 7 -5 q5 3 9 0 q-1 6 5 8 q-6 4 -3 10 q-7 -2 -10 4 q-4 -6 -12 -3Z" fill="#245a31" stroke="#173d22" stroke-width=".7"/><path d="M60 28 q-6 -6 -4 -14 q-6 1 -7 -5 q-5 3 -9 0 q1 6 -5 8 q6 4 3 10 q7 -2 10 4 q4 -6 12 -3Z" fill="#2d6a3a" stroke="#173d22" stroke-width=".7"/><circle cx="29" cy="26" r="5" fill="url(#hb)"/><circle cx="37" cy="24" r="5" fill="url(#hb)"/><circle cx="33" cy="32" r="5" fill="url(#hb)"/><defs><radialGradient id="hb" cx=".35" cy=".3"><stop offset="0" stop-color="#ff7b7b"/><stop offset="1" stop-color="#a3111f"/></radialGradient></defs></svg>`;
    const last = secs[secs.length - 1];
    // No pine garland on the title page (the owner asked for none).
    { let q = 17; const r = () => { q = (q * 16807) % 2147483647; return (q - 1) / 2147483646; };
      const flake = (s, o) => `<svg width="${s}" height="${s}" viewBox="-10 -10 20 20" style="display:block;opacity:${o}"><g stroke="#9fb3c8" stroke-width="1.4" stroke-linecap="round" fill="none">${[0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a})"><line x1="0" y1="0" x2="0" y2="-8.5"/><line x1="0" y1="-5" x2="-2.6" y2="-7.4"/><line x1="0" y1="-5" x2="2.6" y2="-7.4"/></g>`).join('')}</g><circle r="1.4" fill="#a7bacd"/></svg>`;
      const sprig = (k) => `<svg width="${34*k}" height="${20*k}" viewBox="0 0 34 20" style="display:block"><defs><radialGradient id="rb" cx=".35" cy=".3"><stop offset="0" stop-color="#ff7b7b"/><stop offset="1" stop-color="#a3111f"/></radialGradient></defs><path d="M17 12 q-4 -3 -6 -8 q-2 3 -5 2 q1 3 -2 5 q3 1 3 4 q3 -2 5 0 q1 -3 5 -3Z" fill="#245a31" stroke="#173d22" stroke-width=".5"/><path d="M17 12 q4 -3 6 -8 q2 3 5 2 q-1 3 2 5 q-3 1 -3 4 q-3 -2 -5 0 q-1 -3 -5 -3Z" fill="#2d6a3a" stroke="#173d22" stroke-width=".5"/><circle cx="14.6" cy="12.6" r="2.6" fill="url(#rb)"/><circle cx="19.4" cy="12.6" r="2.6" fill="url(#rb)"/><circle cx="17" cy="16.4" r="2.6" fill="url(#rb)"/></svg>`;
      const textRight = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return rg.getBoundingClientRect().right; };
      const put = (host, html, x, y) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x}px;top:${y}px;pointer-events:none;z-index:0`; d.innerHTML = html; host.appendChild(d); };
      let n = 0;
      for (const row of []) { if (!row.offsetParent) continue; const hr = row.getBoundingClientRect(); const spans = [...row.querySelectorAll('span')].filter(e => e.children.length === 0 && e.textContent.trim());
        const name = row.querySelector('span.font-bold') || spans[0]; const amt = spans[spans.length - 1]; if (!name || !amt || name === amt) continue;
        const a = textRight(name) + 16, b = amt.getBoundingClientRect().left - 16; if (b - a < 34) continue;
        if (r() > 0.5) continue; n++;
        const pick = r(), x = a + (b - a) * r();
        if (pick < 0.3) put(row, sprig(0.95 + r() * 0.3), Math.min(x, b - 40) - hr.left - 4, 8 + r() * 22);
        else { const sz = 13 + r() * 9; put(row, flake(sz, 0.75 + r() * 0.25), Math.min(x, b - sz) - hr.left, 6 + r() * (44 - sz)); if (b - a > 80 && r() > 0.6) { const s2 = 10 + r() * 4; put(row, flake(s2, 0.65), a + (b - a) * r() - hr.left, 6 + r() * 40); } } }
      { const list = secs[secs.length - 1]; const money = /^[^\w\s]*\s?[\d,]+(\.\d+)?$|^(Ks|\$)\s?[\d,.]+$/;
        const leafs = list ? [...list.querySelectorAll('*')].filter(e => e.offsetParent && e.children.length === 0 && e.textContent.trim()) : [];
        const lines = []; for (const e of leafs) { const r0 = e.getBoundingClientRect(); const cy = (r0.top + r0.bottom) / 2; let L = lines.find(l => Math.abs(l.cy - cy) < 8); if (!L) { L = { cy, items: [] }; lines.push(L); } L.items.push(e); }
        const lr = list ? list.getBoundingClientRect() : null;
        for (const L of lines) { L.items.sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left); const first = L.items[0], lastI = L.items[L.items.length - 1];
          if (/^\d+ times$|^\d+%$/.test(first.textContent.trim())) continue;
          const a = textRight(first) + 16, b = (L.items.length > 1 ? lastI.getBoundingClientRect().left : lr.right - 24) - 16; if (b - a < 40) continue; if (r() > 0.55) continue;
          const x = a + (b - a) * r(); list.style.position = 'relative';
          if (r() < 0.35) put(list, sprig(0.95 + r() * 0.25), Math.min(x, b - 38) - lr.left, L.cy - lr.top - 10);
          else { const sz = 13 + r() * 7; put(list, flake(sz, 0.8), Math.min(x, b - sz) - lr.left, L.cy - lr.top - sz / 2 + (r() - 0.5) * 6); } } }
      for (const btn of document.querySelectorAll('main section button')) { if (!btn.offsetParent || !/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d/.test(btn.textContent.trim())) continue; const hd = btn.parentElement; const tot = hd.lastElementChild; if (!tot || tot === btn) continue;
        const a = btn.getBoundingClientRect().right + 14, b = tot.getBoundingClientRect().left - 14; if (b - a < 44) continue; hd.style.position = 'relative'; const hr = hd.getBoundingClientRect();
        const hx = a + (b - a - 30) * r() - hr.left; if (r() > 0.5) put(hd, sprig(1 + r() * 0.2), hx, hr.height / 2 - 9 + (r() - 0.5) * 6); else put(hd, flake(14 + r() * 4, 0.85), hx, hr.height / 2 - 6 + (r() - 0.5) * 6); }
    }
    window.__secs = secs.length;
    for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e);
      if (/rgb\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255|154, 163, 255)\)/.test(cs.color)) e.style.color = '#e8c170';
      if (/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(/rgba?\((27, 43, 255|20, 38, 245|43, 98, 255)/g, 'rgba(90, 15, 28'); }
  }, { scene, garland, swag });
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
  }, { targets: ['!^Total spent', '^Mon, 21 Dec'], dark: true });
  // Snowy hills and trees at the very bottom of the page (under the last card).
  { const W = await p.evaluate(() => [...document.querySelectorAll('main section')].pop().getBoundingClientRect().width);
    await p.evaluate((html) => { const last = [...document.querySelectorAll('main section')].pop(); const d = document.createElement('div'); d.style.cssText = 'margin:6px -16px -6px;pointer-events:none;-webkit-mask-image:linear-gradient(to bottom,#000 80%,transparent);mask-image:linear-gradient(to bottom,#000 80%,transparent)'; d.innerHTML = html; last.after(d); }, snowHill(W + 32, 120, true)); }
  await p.screenshot({ path: 'xtid-1.png' });
  await p.screenshot({ path: 'xtid-full.png', fullPage: true });
  await p.evaluate(() => window.scrollTo(0, 99999)); await p.waitForTimeout(300); await p.screenshot({ path: 'xtid-end.png' });
  await b.close();
})();
