// Christmas theme Themes & Color page mockup (dark). The page does not exist yet: the script opens /income on the
// test server, swaps in the new page content (two tabs), then draws the theme over it. TAB=Themes (default) or TAB=Color.
// Saves xthd-<TAB>-1.png (top) and xthd-<TAB>-end.png (scrolled to the end).
// Needs: npm run test:server (port 5199), Playwright, and the Fluent Emoji icon set:
//   npm pack @iconify-json/fluent-emoji-flat && tar xzf iconify-json-fluent-emoji-flat-*.tgz
//   FLUENT_ICONS=$PWD/package/icons.json TAB=Color node .ai-rules/design/themes/christmas/mockup-themes-dark.cjs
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
<g transform="translate(322 6) scale(.66)">${bellsArt(1)}</g>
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
// Builds the Themes & Color page content (the page does not exist yet in the app).
const themeTiles = (main) => {
  const T = [
    ['Color', 'Any day', 'artist-palette', 'linear-gradient(140deg,#4fb6ff,#2b62ff 55%,#1426f5)'],
    ['Forest', 'Any day', 'evergreen-tree', 'linear-gradient(140deg,#8cc27f,#2f6b3f 55%,#1d4a2b)'],
    ['Christmas', '15 – 28 Dec', 'christmas-tree', 'linear-gradient(140deg,#b3243a,#8e1b2c 55%,#5a0f1c)'],
    ['New Year', '29 Dec – 4 Jan', 'fireworks', 'linear-gradient(140deg,#3b3f8f,#22266b 55%,#12143d)'],
    ['Valentine', '4 – 17 Feb', 'heart-with-ribbon', 'linear-gradient(140deg,#ff9cbc,#e0457b 55%,#a51d4f)'],
    ['Thingyan', '3 – 20 Apr', 'droplet', 'linear-gradient(140deg,#8fdcf2,#2a9fd6 55%,#1a6fb0)'],
  ];
  return T.map(([n, d, icon, g]) => { const sel = n === 'Christmas';
    return `<button type="button" style="position:relative;display:flex;flex-direction:column;gap:8px;padding:7px 7px 10px;border-radius:20px;text-align:left;background:var(--card);border:${sel ? `2px solid ${main}` : '1.5px solid var(--border)'};${sel ? '' : 'margin:.5px;'}">
      <span style="position:relative;display:block;height:70px;border-radius:14px;background:${g};overflow:hidden">
        <span style="position:absolute;left:10px;right:44%;top:14px;height:6px;border-radius:3px;background:rgba(255,255,255,.55)"></span>
        <span style="position:absolute;left:10px;right:62%;top:26px;height:6px;border-radius:3px;background:rgba(255,255,255,.35)"></span>
        <span style="position:absolute;right:6px;bottom:4px;width:42px;height:42px">${ic(icon, 0, 0, 42)}</span>
      </span>
      <span style="display:flex;align-items:center;gap:6px;padding:0 4px"><span style="font-size:15px;font-weight:700">${n}</span>${sel ? `<span style="font-size:11px;font-weight:700;color:#fff;background:${main};border-radius:999px;padding:2px 7px">Now</span>` : ''}</span>
      <span style="padding:0 4px;margin-top:-6px;font-size:12px;color:var(--muted-foreground)">${d}</span>
      ${sel ? `<span style="position:absolute;right:13px;top:13px;width:22px;height:22px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.25)"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="${main}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>` : ''}
    </button>`; }).join('');
};
const themesPage = (main) => {
  const label = (t) => `<span style="padding-left:6px;font-size:13px;font-weight:700;color:var(--muted-foreground)">${t}</span>`;
  const sw = (on) => `<span role="switch" aria-checked="${on}" style="position:relative;flex:none;width:52px;height:32px;border-radius:999px;background:${on ? main : '#c9cad6'}"><span style="position:absolute;top:4px;left:${on ? 24 : 4}px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25)"></span></span>`;
  const row = (t, s, on, last) => `<div style="display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 0;${last ? '' : 'border-bottom:1px solid var(--border)'}"><span style="flex:1;display:flex;flex-direction:column;gap:2px"><span style="font-size:16px;font-weight:600">${t}</span><span style="font-size:13px;color:var(--muted-foreground)">${s}</span></span>${sw(on)}</div>`;
  const dot = (n, c, sel) => `<span style="display:flex;flex-direction:column;align-items:center;gap:6px"><span style="width:42px;height:42px;border-radius:50%;background:${c};${sel ? 'box-shadow:0 0 0 3px var(--card),0 0 0 5px ' + c : ''}"></span><span style="font-size:13px;font-weight:600">${n}</span></span>`;
  return `<div style="display:flex;flex-direction:column;gap:14px">
    <div style="display:flex;flex-direction:column;gap:6px">${label('Theme')}
      <div data-theme-card class="rounded-[24px]" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px;border-radius:24px;background:var(--card)">${themeTiles(main)}</div></div>
    <div style="display:flex;flex-direction:column;gap:6px">${label('Color')}
      <div class="rounded-[24px] bg-card" style="padding:14px 16px 16px;display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;gap:26px;padding-left:4px;opacity:.75">${dot('Blue', '#6f7bff', true)}${dot('Violet', '#9b7bff')}${dot('Plum', '#c46bc4')}</div>
        <span style="font-size:13px;color:var(--muted-foreground)">Only for the Color theme. Christmas uses its own colors.</span></div></div>
    <div style="display:flex;flex-direction:column;gap:6px">${label('Options')}
      <div class="rounded-[24px] bg-card" style="padding:0 16px">${row('Seasonal themes', 'Festival themes turn on by themselves on their days', true)}${row('Animations', 'Falling snow, fireworks and more', true, true)}</div></div>
  </div>`;
};

// Two tabs: "Themes" (theme cards + options) and "Color" (Blue / Violet / Plum).
const TAB = process.env.TAB || 'Themes';
const tabsBar = (main, tab) => `<div role="tablist" style="display:flex;gap:2px;padding:3px;border-radius:15px;background:var(--panel)">${['Themes', 'Color'].map(t => `<button type="button" role="tab" aria-selected="${t === tab}" style="flex:1;height:42px;border-radius:12px;font-size:15px;font-weight:700;${t === tab ? `background:${main};color:#fff;box-shadow:0 6px 14px -8px rgba(90,15,28,.6)` : 'color:var(--foreground)'}">${t}</button>`).join('')}</div>`;
const colorTab = (main, dark) => {
  const C = [['Blue', 'linear-gradient(140deg,#4fb6ff,#2b62ff 55%,#1426f5)'], ['Violet', 'linear-gradient(140deg,#9b7bff,#6a3df0 55%,#4b1fc8)'], ['Plum', 'linear-gradient(140deg,#d9558f,#9a2f8e 55%,#5a1d66)']];
  // Circles (owner prefers circles). Buttons, so the snow cap keeps clear of them.
  const tile = ([n, g]) => { const sel = n === 'Blue';
    return `<span style="display:flex;flex-direction:column;align-items:center;gap:8px"><button type="button" aria-label="${n}" style="position:relative;width:60px;height:60px;border-radius:50%;background:${g};${sel ? 'box-shadow:0 0 0 3px var(--card),0 0 0 5.5px #2c63ff' : ''}">${sel ? `<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>` : ''}</button><span style="font-size:14px;font-weight:700">${n}</span></span>`; };
  return `<div class="rounded-[24px] bg-card" style="padding:16px;display:flex;flex-direction:column;gap:12px">
      <span style="display:flex;flex-direction:column;gap:3px"><span style="font-size:16px;font-weight:700">Christmas is on now</span>
      <span style="font-size:13px;color:var(--muted-foreground)">Colors work only with the Color theme. Christmas uses its own colors.</span></span>
      <button type="button" style="height:46px;border-radius:15px;border:1.5px solid ${dark ? '#e8c170' : main};color:${dark ? '#e8c170' : main};font-size:15px;font-weight:700">Use Color theme</button></div>
    <div style="display:flex;flex-direction:column;gap:6px"><span style="padding-left:6px;font-size:13px;font-weight:700;color:var(--muted-foreground)">Color</span>
      <div data-color-card class="rounded-[24px]" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;padding:26px 12px 18px;background:var(--card)"><span style="display:contents">${C.map(tile).join('')}</span></div>
      <span style="padding:2px 8px;font-size:13px;color:var(--muted-foreground)">Saved: Blue. It comes back when you use the Color theme.</span></div>`;
};
const themesPage2 = (main, dark) => {
  const full = themesPage(main);
  const m = full.match(/^<div style="display:flex;flex-direction:column;gap:14px">([\s\S]*)<\/div>\s*$/);
  const parts = m[1].split(/(?=\s*<div style="display:flex;flex-direction:column;gap:6px">)/).filter(x => x.trim());
  const body = TAB === 'Color' ? colorTab(main, dark) : parts[0] + parts[2];
  return `<div style="display:flex;flex-direction:column;gap:14px">${tabsBar(main, TAB)}${body}</div>`;
};

const css = `
.dark{--blue:#b8243a;--link:#e8c170;--highlight:#3a1a20;--avatar:#3a1a20;--avatar-foreground:#f0c36d;--page:#120a0c;--panel:#120a0c;--card:#1f1416;--border:#33242a;--soft:#2a1b1f;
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
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199/income'); await p.waitForTimeout(3500);
  // Turn the Income page into the Themes & Color page: same header, new content.
  await p.evaluate((html) => {
    const h = [...document.querySelectorAll('h1')].find(e => /^Income$/.test(e.textContent.trim()) && e.offsetParent); h.textContent = 'Themes & Color'; h.classList.remove('truncate'); h.style.overflow = 'visible'; h.style.whiteSpace = 'nowrap'; h.style.textOverflow = 'clip';
    let hd = h.parentElement; while (hd && hd.querySelectorAll('button').length < 2) hd = hd.parentElement;
    [...hd.querySelectorAll('button')].filter(b => b.offsetParent && !b.contains(h) && b.getBoundingClientRect().left > 150).forEach(b => b.style.visibility = 'hidden');
    const top = [...document.querySelectorAll('main div')].find(e => /bg-inverse/.test(String(e.className)) && e.offsetParent); top.parentElement.outerHTML = html;
    const add = [...document.querySelectorAll('button')].find(e => e.offsetParent && e.textContent.trim() === 'Add income'); let f = add; while (f && getComputedStyle(f).position !== 'fixed') f = f.parentElement; (f || add).style.display = 'none';
  }, themesPage2('#b8243a', true)); await p.waitForTimeout(300);
  await p.addStyleTag({ content: css + `.fx-gold{inset:6px;border-radius:20px}` });
  await p.evaluate((s) => { const m = document.querySelector('main'); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = s.scene; m.prepend(d);
    const h = [...document.querySelectorAll('h1')].find(e => /^Themes & Color$/.test(e.textContent.trim()) && e.offsetParent); if (h) h.style.color = '#f7e9d6';
    const spent = [...document.querySelectorAll('main div')].find(e => e.offsetParent && /bg-inverse/.test(String(e.className)) && /^December 2026/.test(e.textContent.trim()));
    if (spent) { spent.style.position = 'relative'; spent.style.backgroundImage = 'var(--money-gradient)'; spent.style.color = '#fff'; spent.style.boxShadow = '0 14px 30px -14px rgba(90,15,28,.55)';
      for (const e of spent.querySelectorAll('*')) { const big = /^\$|^Ks/.test(e.textContent.trim()) && e.children.length === 0 && parseFloat(getComputedStyle(e).fontSize) > 20; e.style.color = big ? '#fff' : 'rgba(255,255,255,.85)'; }
      spent.insertAdjacentHTML('afterbegin', '<div class="fx-gold"></div>'); }
    const addBtn = [...document.querySelectorAll('button')].find(e => e.offsetParent && e.textContent.trim() === 'Add income'); if (addBtn) { addBtn.style.background = '#b8243a'; addBtn.style.color = '#fff'; addBtn.style.boxShadow = '0 12px 26px -12px rgba(90,15,28,.6)'; }
    for (const e of document.querySelectorAll('main *')) { if (e.children.length || !e.textContent.trim()) continue; const c0 = getComputedStyle(e).color; const m = c0.match(/rgb\((\d+), (\d+), (\d+)\)/); if (m && +m[2] > +m[1] + 40 && +m[2] > +m[3] + 20) e.style.color = '#6fbf83'; }
    for (const bt of document.querySelectorAll('main button')) { const t = bt.textContent.trim(); const bg = getComputedStyle(bt).backgroundColor; if ((t === 'By title' || t === 'All') && /rgb\((1[0-9]|2[0-9]|[0-9]), /.test(bg)) { bt.style.background = '#8e1b2c'; bt.style.color = '#fff'; } }
    const secs = [...document.querySelectorAll('main section, main div, main ul')].filter(e => e.offsetParent && /bg-card/.test(String(e.className)) && /rounded-\[/.test(String(e.className)) && e.getBoundingClientRect().height > 80 && !/^Total spent/.test(e.textContent.trim()) && !/^Day|By title/.test(e.textContent.trim())).filter((e, i, arr) => !arr.some(o => o !== e && o.contains(e)));
    const holly = `<svg width="64" height="40" viewBox="0 0 64 40" style="position:absolute;right:22px;top:-30px;pointer-events:none;z-index:3"><path d="M4 30 q6 -6 4 -14 q6 1 7 -5 q5 3 9 0 q-1 6 5 8 q-6 4 -3 10 q-7 -2 -10 4 q-4 -6 -12 -3Z" fill="#245a31" stroke="#173d22" stroke-width=".7"/><path d="M60 28 q-6 -6 -4 -14 q-6 1 -7 -5 q-5 3 -9 0 q1 6 -5 8 q6 4 3 10 q7 -2 10 4 q4 -6 12 -3Z" fill="#2d6a3a" stroke="#173d22" stroke-width=".7"/><circle cx="29" cy="26" r="5" fill="url(#hb)"/><circle cx="37" cy="24" r="5" fill="url(#hb)"/><circle cx="33" cy="32" r="5" fill="url(#hb)"/><defs><radialGradient id="hb" cx=".35" cy=".3"><stop offset="0" stop-color="#ff7b7b"/><stop offset="1" stop-color="#a3111f"/></radialGradient></defs></svg>`;
    const last = secs[secs.length - 1];
    // No pine garland on the Income page (the owner asked for none).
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
      for (const list of secs) { const money = /^[^\w\s]*\s?[\d,]+(\.\d+)?$|^(Ks|\$)\s?[\d,.]+$/;
        const leafs = list ? [...list.querySelectorAll('*')].filter(e => e.offsetParent && e.children.length === 0 && e.textContent.trim()) : [];
        const lines = []; for (const e of leafs) { const r0 = e.getBoundingClientRect(); const cy = (r0.top + r0.bottom) / 2; let L = lines.find(l => Math.abs(l.cy - cy) < 8); if (!L) { L = { cy, items: [] }; lines.push(L); } L.items.push(e); }
        const lr = list ? list.getBoundingClientRect() : null;
        for (const L of lines) { L.items.sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left); const first = L.items[0], lastI = L.items[L.items.length - 1];
          if (/^\d+ times$|^\d+%$/.test(first.textContent.trim())) continue;
          const a = textRight(first) + 16, b = (L.items.length > 1 ? lastI.getBoundingClientRect().left : lr.right - 24) - 16; if (b - a < 40) continue; if (r() > 0.55) continue;
          const x = a + (b - a) * r(); list.style.position = 'relative';
          const hit = (bx, by, bw, bh) => leafs.some(e => { const rg = document.createRange(); rg.selectNodeContents(e); const q3 = rg.getBoundingClientRect(); return !(bx + bw + 6 < q3.left || bx - 6 > q3.right || by + bh + 6 < q3.top || by - 6 > q3.bottom); });
          if (r() < 0.35) { const k = 0.95 + r() * 0.25, X = Math.min(x, b - 38); if (!hit(X, L.cy - 10, 34 * k, 20 * k)) put(list, sprig(k), X - lr.left, L.cy - lr.top - 10); }
          else { const sz = 13 + r() * 7; const X = Math.min(x, b - sz), Y = L.cy - sz / 2 + (r() - 0.5) * 6; if (!hit(X, Y, sz, sz)) put(list, flake(sz, 0.8), X - lr.left, Y - lr.top); } } }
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
    const pick = (re0) => { const any = re0[0] === '!'; const rx = new RegExp(any ? re0.slice(1) : re0); const all = [...document.querySelectorAll('body *')].filter(e => e.offsetParent && (!any || e.getBoundingClientRect().width > 250) && (any || /bg-card/.test(String(e.className))) && /rounded/.test(String(e.className)) && rx.test(e.textContent.trim()));
      all.sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height); return all[0]; };
    const col = dark ? { a: '#f4f6f9', b: '#e6ecf2', c: '#c4d0dc', st: '#aebccb', sh: 'rgba(0,0,0,.45)' } : { a: '#ffffff', b: '#f7fafc', c: '#dfe8f0', st: '#b9c8d6', sh: 'rgba(60,90,120,.28)' };
    targets.forEach((re1, i) => { const LEFT = re1.startsWith('L|'); const re = LEFT ? re1.slice(2) : re1; const card = pick(re); if (!card) { console.log('NO CARD', re); return; }
      const cr = card.getBoundingClientRect(); const W = Math.round(cr.width); const X0 = Math.round(W * 0.5);
      let textTop = 60; { const tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT); let tn; while ((tn = tw.nextNode())) { if (!tn.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(tn); const r = rg.getBoundingClientRect(); if ((LEFT ? r.left < cr.left + X0 + 6 : r.right > cr.left + X0 - 6) && r.width) textTop = Math.min(textTop, r.top - cr.top); } }
      for (const e of card.querySelectorAll('svg, button')) { if (e.closest('[data-snow]')) continue; const r = e.getBoundingClientRect(); if (r.width && (LEFT ? r.left < cr.left + X0 + 6 : r.right > cr.left + X0 - 6) && r.top - cr.top > 0) textTop = Math.min(textTop, r.top - cr.top); }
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
      const svg = `<svg data-snow width="${W}" height="${E + 40}" viewBox="0 0 ${W} ${E + 40}" style="position:absolute;left:0;top:-${E}px;pointer-events:none;z-index:4;${LEFT ? 'transform:scaleX(-1);' : ''}overflow:visible;filter:drop-shadow(0 2px 3px ${col.sh})"><defs><linearGradient id="sng${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col.a}"/><stop offset=".55" stop-color="${col.b}"/><stop offset="1" stop-color="${col.c}"/></linearGradient><linearGradient id="icg${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#cfe3f4" stop-opacity=".55"/></linearGradient></defs>${ice}<path d="${top}${bot}" fill="url(#sng${i})" stroke="${col.st}" stroke-width=".8"/><path d="${top}" fill="none" stroke="#ffffff" stroke-width="1.4" opacity=".9"/>${spk}</svg>`;
      if (getComputedStyle(card).position === 'static') card.style.position = 'relative'; card.style.overflow = 'visible';
      let pp = card.parentElement; for (let k = 0; k < 4 && pp; k++) { if (getComputedStyle(pp).overflow !== 'visible' && pp.tagName !== 'MAIN') pp.style.overflow = 'visible'; pp = pp.parentElement; }
      card.insertAdjacentHTML('beforeend', svg); console.log('cap', re, 'textTop', Math.round(textTop)); });
  }, { targets: (TAB === 'Color' ? ['^Christmas is on now', '!^Blue\\s*Violet\\s*Plum$'] : ['!Any day\\s*Forest', '^Seasonal themes']), dark: true });
  await p.screenshot({ path: `xthd-${TAB}-1.png` });
  await p.screenshot({ path: `xthd-${TAB}-full.png`, fullPage: true });
  await p.evaluate(() => window.scrollTo(0, 99999)); await p.waitForTimeout(300); await p.screenshot({ path: `xthd-${TAB}-end.png` });
  await b.close();
})();
