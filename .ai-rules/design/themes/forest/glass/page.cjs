// Forest theme, glass style: mockup for any page except Home (light or dark), drawn over the real page on the test server.
// Same backgrounds, glass cards, fir branches, glossy button and floating menu bar as the glass Home.
// Usage: node page.cjs <route> <light|dark> <name> <outdir>   ->  <name>[-dark].png, -middle.png, -end.png
const { chromium } = require('playwright');
const G = '/home/user/daily-expense/.ai-rules/design/themes/forest/glass/';
const [route = '/history', mode = 'light', name = 'history', out = __dirname, clicks = ''] = process.argv.slice(2); const dark = mode === 'dark';  // clicks: texts to tap first, split by '>' (opens a popup)
const scene = `<img src="data:image/png;base64,${require('fs').readFileSync(G + (dark ? 'glass-bg-dark.png' : 'glass-bg-light.png')).toString('base64')}" style="width:100%;height:100%;object-fit:cover;object-position:top;display:block">`;
const gold = dark ? 'linear-gradient(135deg,#4d6e45 0%,#3b5a36 55%,#2b4428 100%)' : 'linear-gradient(135deg,#6b8f5c 0%,#4f7445 55%,#3a5a34 100%)';  // money card: moss (chosen 2026-12-28)
const css = `
:root,.dark{--blue:${dark ? '#2e7a52' : '#1f5a3c'};--link:${dark ? '#9fd6b2' : '#1d5638'};--highlight:${dark ? '#17281e' : '#e3ece6'};--avatar:${dark ? '#1c3226' : '#dde8e0'};--avatar-foreground:${dark ? '#9ed6b2' : '#1d5638'};
 --money-gradient:${gold};--money-behind-1:${dark ? '#2b4428' : '#3f6038'};--money-behind-2:${dark ? '#1f331d' : '#2f4a2a'};
 --page:transparent;--glow-phone:transparent;--glow-main:transparent;--card:${dark ? '#13211a' : '#eef3ea'};--panel:${dark ? '#0f1a14' : '#e8efe3'};
 --donut-1:#d48fb3;--donut-2:#8eb69b;--donut-3:#ecc36b;--donut-4:#eb7f78;--ring-over:#ee8a7f;--ring-near:#ecc36b;}
#fx-scene{position:fixed;inset:0;z-index:0;pointer-events:none} body,#root{background:${dark ? '#0a130d' : '#f6f2e7'}}
main{position:relative} main > *:not(#fx-scene), [data-fx-root] > *:not(#fx-scene){position:relative;z-index:1}
.fx-glass{background:${dark ? 'rgba(14,28,20,.56)' : 'rgba(255,253,246,.64)'} !important;-webkit-backdrop-filter:blur(14px) saturate(1.25);backdrop-filter:blur(14px) saturate(1.25);
  border:1px solid ${dark ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.7)'} !important;box-shadow:inset 0 1px 0 ${dark ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.85)'},0 8px 26px ${dark ? 'rgba(0,0,0,.35)' : 'rgba(40,50,25,.14)'} !important;--muted-foreground:${dark ? '#b9c7bd' : '#46534a'}}
.fx-glass [class*='bg-card']:not(.fx-glass):not(.fx-clear), .fx-glass [class*='bg-panel'], .fx-glass [class*='bg-soft'], .fx-glass .fx-inner{background:transparent !important;box-shadow:inset 0 0 0 1px ${dark ? 'rgba(255,255,255,.14)' : 'rgba(60,70,50,.16)'} !important}
.fx-spray{${dark ? 'filter:brightness(.6) saturate(.85)' : ''}}
.fx-glass-btn{background:linear-gradient(180deg,#36805a 0%,#24623f 50%,#1e5638 100%) !important;border:1px solid rgba(255,255,255,.22) !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.3),inset 0 -2px 5px rgba(0,0,0,.12),0 6px 16px rgba(31,90,60,.28) !important;position:relative;overflow:hidden;color:#fff !important}
.fx-glass-btn::before{content:'';position:absolute;left:6%;right:6%;top:1px;height:38%;border-radius:999px;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,0));pointer-events:none}
.fx-bar-wrap{background:transparent !important;box-shadow:none !important;border-top:0 !important}
.fx-bar-wrap::before{content:'';position:absolute;left:10px;right:10px;bottom:4px;top:var(--bar-top);z-index:-1;background:${dark ? 'rgba(13,24,18,.97)' : 'rgba(240,243,236,.97)'};-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);
  border:1px solid ${dark ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.75)'};border-radius:30px;box-shadow:inset 0 1px 0 ${dark ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.8)'},0 8px 24px ${dark ? 'rgba(0,0,0,.4)' : 'rgba(40,50,25,.16)'}}
`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' });
  const p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  if (process.env.LOGGEDOUT) await p.addInitScript(() => { window.__loggedOut = true; });
  await p.addInitScript(() => { let db; Object.defineProperty(window, '__DB', { configurable: true, get: () => db, set: (v) => { db = v;
    db.expenses.users.test.preferences.limits = { show: true, months: { '2026-12': { usd: { month: { v: 600 } } } } }; } }); });
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199' + route); await p.waitForTimeout(4500);
  for (const t of clicks.split('>').filter(Boolean)) { console.log('tap', t); const loc = t.startsWith('@') ? p.locator(t.slice(1)).first() : p.getByText(t, { exact: true }).first(); await loc.click(); await p.waitForTimeout(1200); }
  await p.evaluate(() => { for (const dlg of document.querySelectorAll('[role=dialog]')) { let root = null; for (let q = dlg; q && q !== document.body; q = q.parentElement) if (getComputedStyle(q).position === 'fixed') root = q; if (root && root.parentElement !== document.body) { document.body.appendChild(root); root.dataset.fxPop = 1; } } });
  await p.addStyleTag({ content: css });
  await p.addScriptTag({ path: G + 'fir-branches.js' });
  await p.evaluate(([s, dark]) => {
    const m = document.querySelector('main') || (() => {  const r = document.querySelector('#root > div > div'); r.parentElement.style.background = 'transparent'; r.style.background = 'transparent'; r.style.position = 'relative'; r.dataset.fxRoot = 1; return r; })(); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = s; m.prepend(d);
    const solid = (e) => { const bg = getComputedStyle(e).backgroundColor; return bg !== 'rgba(0, 0, 0, 0)' && getComputedStyle(e).backgroundImage === 'none'; };
    // page titles on the photo
    for (const h of m.querySelectorAll('h1, h2')) { if (!h.offsetParent) continue; let inCard = false; for (let e = h.parentElement; e && e !== m; e = e.parentElement) if (solid(e)) { inCard = true; break; } if (!inCard) h.style.color = dark ? '#f1f5ef' : '#13281b'; }
    // blue accents to theme green
    const blues = /rgb\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255|154, 163, 255)\)/, blueSh = /rgba?\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255)/g;
    for (const e of document.body.querySelectorAll('*')) { const cs = getComputedStyle(e);
      if (blues.test(cs.color)) e.style.color = dark ? '#9fd6b2' : '#1d5638';
      if (blues.test(cs.backgroundColor)) e.style.backgroundColor = dark ? '#2e7a52' : '#1f5a3c';
      if (blueSh.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(blueSh, 'rgba(10, 30, 20'); }
    // selected pills (black in light, white in dark) to theme green
    for (const bt of m.querySelectorAll('button')) { if (!bt.offsetParent) continue; const bg = getComputedStyle(bt).backgroundColor; const t = bt.textContent.trim();
      if ((!dark && /^rgb\(([0-2]?[0-9]), ([0-2]?[0-9]), ([0-2]?[0-9])\)$/.test(bg)) || (dark && /^rgb\(2[3-5][0-9], 2[3-5][0-9], 2[3-5][0-9]\)$/.test(bg) && t.length < 14)) { bt.style.background = dark ? '#2e7a52' : '#1f5a3c'; bt.style.color = '#fff'; bt.dataset.fxSel = 1; } }
    // selected segment marks (black in light, white in dark, often a sliding box behind the buttons) to theme green
    for (const e of document.body.querySelectorAll('*')) { if (!e.offsetParent) continue; const r = e.getBoundingClientRect(); if (r.width > 220 || r.height < 28 || r.height > 64) continue;
      const bg = getComputedStyle(e).backgroundColor; const hit = dark ? /^rgb\(2[3-5][0-9], 2[3-5][0-9], 2[3-5][0-9]\)$/.test(bg) : /^rgb\(([0-2]?[0-9]), ([0-2]?[0-9]), ([0-2]?[0-9])\)$/.test(bg);
      if (!hit || e.closest('.fx-glass-btn')) continue; e.style.background = dark ? '#2e7a52' : '#1f5a3c'; e.dataset.fxSel = 1; e.querySelectorAll('*').forEach(k => k.style.color = '#fff'); e.style.color = '#fff'; }
    // Income summary card: deep forest green with white text (like the money card, never glass);
    // big black/white action buttons (Add income) get the same glossy green as Add expense
    for (const e of m.querySelectorAll('.bg-income-card')) { e.style.setProperty('background', dark ? 'linear-gradient(135deg,#2a6446 0%,#1f5238 55%,#173f2b 100%)' : 'linear-gradient(135deg,#2f6f4c 0%,#24583c 55%,#1b4630 100%)', 'important'); e.style.boxShadow = 'inset 0 1px 0 rgba(255,255,255,.22), 0 10px 26px rgba(20,40,28,.25)'; e.querySelectorAll('*').forEach(k => k.style.color = k.matches('div,span,p') && k.children.length === 0 && !/\$|Ks|฿|៛/.test(k.textContent.slice(0,2)) ? 'rgba(255,255,255,.82)' : '#fff'); e.dataset.fxSel = 1; }
    for (const btn of document.querySelectorAll('button.bg-selected, button[class*="bg-selected"]')) if (btn.getBoundingClientRect().width > 250) { btn.classList.add('fx-glass-btn'); btn.style.color = '#fff'; }
    // glass on every card: top-level rounded boxes with a solid fill; boxes inside them become soft inner glass
    const boxes = [...m.querySelectorAll('*')].filter(e => { if (!e.offsetParent || e.closest('#fx-scene')) return false; const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      return parseFloat(cs.borderTopLeftRadius) >= 12 && r.width >= 60 && r.height >= 36 && solid(e) && !/gradient/.test(cs.backgroundImage) && !/rgb\((31, 90, 60|46, 122, 82)\)/.test(cs.backgroundColor) && !e.dataset.fxSel && !e.matches('button') && !/bg-money/.test(e.className); });
    const top = boxes.filter(c => !boxes.some(o => o !== c && o.contains(c)));
    top.forEach(c => { c.classList.add('fx-glass'); if (c.getBoundingClientRect().height > 1500) c.style.setProperty('background', dark ? 'rgba(14,28,20,.74)' : 'rgba(255,253,246,.76)', 'important'); });  // very tall cards: the browser drops the blur, so a bit more tint boxes.filter(c => !top.includes(c)).forEach(c => c.classList.add('fx-inner'));
    // rows that just repeat the card colour (History's swipe rows) become clear, so the card's glass shows through evenly;
    // the swipe actions behind them stay hidden until a swipe
    const cardCol = dark ? 'rgb(19, 33, 26)' : 'rgb(238, 243, 234)';
    for (const c of top) for (const e of c.querySelectorAll('*')) { if (!(e.classList.contains('bg-card') || getComputedStyle(e).backgroundColor === cardCol) || e.classList.contains('fx-inner') || e.classList.contains('fx-glass') || parseFloat(getComputedStyle(e).borderTopLeftRadius) >= 12) continue;
      e.classList.add('fx-clear'); e.style.setProperty('background', 'transparent', 'important'); for (const sib of e.parentElement.children) if (sib !== e && getComputedStyle(sib).position === 'absolute') sib.style.visibility = 'hidden'; }
    // small round buttons (header) glass too
    for (const bt of document.querySelectorAll('header button, main > * button')) { const r = bt.getBoundingClientRect(); if (bt.offsetParent && !bt.dataset.fxSel && r.width <= 56 && r.height <= 56 && solid(bt) && !/rgb\((31, 90, 60|46, 122, 82)\)/.test(getComputedStyle(bt).backgroundColor)) bt.classList.add('fx-glass'); }
    // fir branches in card corners (only on cards big enough), each kept clear of words, numbers, charts and boxes
    let seed = 7; top.filter(c => c.getBoundingClientRect().height >= 90 && c.getBoundingClientRect().width >= 150).forEach(c => {
      const r = c.getBoundingClientRect(), big = r.width > 280 && r.height > 200;
      window.placeSprays(c, big ? [['tr', 120, true], ['br', 100, false], ['bl', 90, false]] : [['br', 70, false], ['tr', 64, false]], seed += 13); });
    // popups: the sheet sits above the menu bar, and the dim behind it stays light so the forest still shows
    for (const dlg of document.querySelectorAll('[role=dialog]')) {
      for (let q = dlg.parentElement; q && q !== document.body; q = q.parentElement) { const cs = getComputedStyle(q); if (cs.position === 'fixed') { q.style.zIndex = 60; for (const k of q.children) if (k !== dlg && !k.contains(dlg) && getComputedStyle(k).position !== 'static') k.style.setProperty('background', dark ? 'rgba(0,0,0,.42)' : 'rgba(20,30,20,.22)', 'important'); } }
      dlg.classList.add('fx-glass'); dlg.style.setProperty('background', dark ? 'rgba(14,28,20,.72)' : 'rgba(250,248,238,.6)', 'important'); dlg.style.backdropFilter = 'blur(26px) saturate(1.3)'; }
    // buttons get the same glass as the rest: big filled buttons glossy green, outline buttons frosted,
    // chips frosted, and every selected green chip or segment gets a small gloss
    const st = document.createElement('style'); st.textContent = `
      .fx-ghost{background:${dark ? 'rgba(255,255,255,.07)' : 'rgba(255,253,246,.42)'} !important;backdrop-filter:blur(14px) saturate(1.25);border:1px solid ${dark ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.75)'} !important;box-shadow:inset 0 1px 0 rgba(255,255,255,${dark ? '.12' : '.7'}),0 4px 14px rgba(20,40,28,.10)}
      .fx-gloss:not(.fx-glass-btn){background-image:linear-gradient(180deg,rgba(255,255,255,.22) 0%,rgba(255,255,255,0) 55%) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 3px 10px rgba(20,60,38,.22) !important;border:1px solid rgba(255,255,255,.18) !important}`;
    document.head.appendChild(st);
    for (const btn of document.querySelectorAll('button')) { if (!btn.offsetParent || btn.closest('.fx-bar-wrap nav')) continue; const r = btn.getBoundingClientRect(), cs = getComputedStyle(btn);
      if (btn.classList.contains('fx-glass-btn')) continue;
      if (r.width > 250 && /bg-(blue|selected)/.test(btn.className)) { btn.classList.add('fx-glass-btn'); btn.style.color = '#fff'; continue; }
      if ((r.width > 250 || btn.closest('[role=dialog]')) && parseFloat(cs.borderTopWidth) >= 1 && cs.backgroundColor === 'rgba(0, 0, 0, 0)' && !btn.closest('.fx-gloss')) { btn.classList.add('fx-ghost'); continue; }
      if (btn.dataset.fxSel || /rgb\((31, 90, 60|46, 122, 82)\)/.test(cs.backgroundColor) || /bg-blue/.test(btn.className)) { btn.classList.add('fx-gloss'); if (/bg-blue/.test(btn.className)) btn.style.backgroundColor = dark ? '#2e7a52' : '#1f5a3c'; continue; }
      if (btn.closest('[role=dialog]') && parseFloat(cs.borderTopLeftRadius) >= 999 && r.height <= 46) btn.classList.add('fx-ghost'); }
    for (const e of document.querySelectorAll('[data-fx-sel]')) e.classList.add('fx-gloss');
    // scroll fades painted in the old card colour leave a pale strip on glass: drop them; round icon buttons (close, arrows) frosted
    for (const e of document.querySelectorAll('[role=dialog] *')) { const cs = getComputedStyle(e); if (/gradient/.test(cs.backgroundImage) && !e.matches('button') && !e.classList.contains('fx-gloss') && !e.classList.contains('fx-glass-btn')) e.style.setProperty('background-image', 'none', 'important'); }
    for (const btn of document.querySelectorAll('button')) { const r = btn.getBoundingClientRect(); if (btn.offsetParent && r.width <= 56 && Math.abs(r.width - r.height) < 4 && parseFloat(getComputedStyle(btn).borderTopLeftRadius) >= 999 && !btn.classList.contains('fx-gloss') && !btn.closest('.fx-bar-wrap')) btn.classList.add('fx-ghost'); }
    // floating button and floating round menu bar
    const btn = [...document.querySelectorAll('button, a')].find(e => /^Add expense$/.test(e.textContent.trim()) && e.offsetParent);
    if (btn) { btn.classList.add('fx-glass-btn'); for (let q = btn.parentElement; q && q !== document.body; q = q.parentElement) { const cs = getComputedStyle(q); if (cs.position === 'fixed' || cs.position === 'sticky') {
      const nav = q.querySelector('nav'); if (nav) { q.classList.add('fx-bar-wrap'); q.style.setProperty('--bar-top', (nav.getBoundingClientRect().top - q.getBoundingClientRect().top - 2) + 'px'); } break; } } }
    else { const nav = [...document.querySelectorAll('nav')].find(n => n.offsetParent && n.getBoundingClientRect().top > 600); if (nav) { let q = nav; while (q.parentElement && getComputedStyle(q).position !== 'fixed') q = q.parentElement; q.classList.add('fx-bar-wrap'); q.style.setProperty('--bar-top', (nav.getBoundingClientRect().top - q.getBoundingClientRect().top - 2) + 'px'); } }
    // small hints sitting straight on the photo get a frosted chip so they stay readable
    for (const e of m.querySelectorAll('p, span, div')) { if (!e.offsetParent || e.children.length > 2 || !/Swipe a row/.test(e.textContent) || e.textContent.length > 80) continue;
      let inCard = false; for (let a = e.parentElement; a && a !== m; a = a.parentElement) if (a.classList.contains('fx-glass')) { inCard = true; break; } if (inCard) continue;
      e.style.cssText += `;background:${dark ? 'rgba(14,28,20,.6)' : 'rgba(255,253,246,.7)'};-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-radius:999px;padding:3px 12px;width:fit-content;margin-left:auto;margin-right:auto;color:${dark ? '#d5e3d9' : '#2f3d33'}`; }
    // section titles and notes sitting straight on the photo get a frosted chip so they stay readable
    const firstH = [...m.querySelectorAll('h1, h2')].find(e => e.offsetParent);
    for (const e of m.querySelectorAll('h2, h3, p, span, div')) { if (!e.offsetParent || e === firstH || e.closest('.fx-glass, button, a, header, .fx-bar-wrap') || e.dataset.fxChip) continue;
      { let g = false; for (let a = e; a && a !== m; a = a.parentElement) if (/gradient/.test(getComputedStyle(a).backgroundImage) || (a !== e && parseFloat(getComputedStyle(a).borderTopLeftRadius) >= 12 && getComputedStyle(a).backgroundColor !== 'rgba(0, 0, 0, 0)')) { g = true; break; } if (g) continue; }
      const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!own || e.getBoundingClientRect().top < 110 || /Swipe a row/.test(e.textContent)) continue;
      if (e.closest('[data-fx-chip]')) continue; e.dataset.fxChip = 1;
      e.style.cssText += `;background:${dark ? 'rgba(14,28,20,.55)' : 'rgba(255,253,246,.72)'};-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-radius:10px;padding:1px 10px;width:fit-content;margin-left:-10px;color:${dark ? '#e2ece5' : '#1f2d24'}`; }
    // the Themes & Color row shows Forest
    for (const e of m.querySelectorAll('*')) { if (e.children.length || e.textContent.trim() !== 'Themes & Color' || !e.offsetParent) continue;
      let row = e; while (row && row.getBoundingClientRect().width < 280) row = row.parentElement; if (!row) continue;
      const tw = document.createTreeWalker(row, NodeFilter.SHOW_TEXT); let t; while ((t = tw.nextNode())) if (t.textContent.trim() === 'Color') t.textContent = t.textContent.replace('Color', 'Forest'); }
  }, [scene, dark]);
  await p.waitForTimeout(400);
  if (process.env.DBG) console.log(await p.evaluate(() => { const e = [...document.querySelectorAll('*')].find(e => e.children.length === 0 && e.textContent.trim() === 'Entertainment' && e.offsetParent); const o = []; for (let q = e; q && q.tagName !== 'MAIN'; q = q.parentElement) o.push(q.className.toString().slice(0, 40) + ' bg=' + getComputedStyle(q).backgroundColor); return o.slice(0, 6).join('\n'); }));
  if (process.env.LOGGEDOUT) await p.evaluate((v) => { window.__fxMoney = v; }, process.env.MONEY || 'moss');
  if (process.env.LOGGEDOUT) await p.evaluate((dark) => {
    // login: no frosted boxes on the text; a soft fog band in the photo behind the title instead
    for (const e of document.querySelectorAll('[data-fx-chip], #root h1, #root h1 + p')) { e.classList.remove('fx-glass'); Object.assign(e.style, { background: 'transparent', backdropFilter: 'none', border: '0', boxShadow: 'none', padding: '', marginLeft: '', borderRadius: '' }); e.querySelectorAll('.fx-spray').forEach(x => x.remove()); }
    const root = document.querySelector('[data-fx-root]'), h = root.querySelector('h1'), t = h.nextElementSibling, rr = root.getBoundingClientRect(), a = h.getBoundingClientRect(), z = t.getBoundingClientRect();
    const band = document.createElement('div'); const c = dark ? '10,19,15' : '246,242,231', k = dark ? .72 : .8;
    Object.assign(band.style, { position: 'absolute', left: 0, right: 0, top: (a.top - rr.top - 70) + 'px', height: (z.bottom - a.top + 140) + 'px', zIndex: 0, pointerEvents: 'none',
      background: `linear-gradient(180deg, rgba(${c},0) 0%, rgba(${c},${k}) 30%, rgba(${c},${k}) 70%, rgba(${c},0) 100%)` });
    root.insertBefore(band, root.children[1]);
    h.style.textShadow = t.style.textShadow = dark ? '0 1px 12px rgba(0,0,0,.5)' : '0 1px 14px rgba(255,250,235,.9)';
    if (!dark) t.style.color = '#3c4a40';
    // money stack: the gold card in front gets a rim and shine; the two cards behind become frosted glass
    for (const e of root.querySelectorAll('[class*="bg-money-behind"]')) Object.assign(e.style, { background: dark ? 'rgba(14,28,20,.5)' : 'rgba(255,253,246,.5)', backdropFilter: 'blur(12px) saturate(1.2)', border: dark ? '1px solid rgba(255,255,255,.16)' : '1px solid rgba(255,255,255,.75)', boxShadow: dark ? '0 8px 22px rgba(0,0,0,.35)' : '0 8px 22px rgba(40,50,25,.14)' });
    const front = [...root.querySelectorAll('[class*="rounded-[28px]"]')].find(e => !/bg-money-behind/.test(e.className));
    if (front) front.style.boxShadow = 'inset 0 1px 0 rgba(255,255,255,.28), inset 0 0 0 1px rgba(255,255,255,.12), 0 14px 30px rgba(60,40,10,.3)';
    const v = window.__fxMoney, G = {
      green: dark ? 'linear-gradient(135deg,#2a6446 0%,#1f5238 55%,#173f2b 100%)' : 'linear-gradient(135deg,#2f6f4c 0%,#24583c 55%,#1b4630 100%)',
      moss:  dark ? 'linear-gradient(135deg,#4d6e45 0%,#3b5a36 55%,#2b4428 100%)' : 'linear-gradient(135deg,#6b8f5c 0%,#4f7445 55%,#3a5a34 100%)' };
    if (front && G[v]) { front.style.background = G[v]; front.style.boxShadow = 'inset 0 1px 0 rgba(255,255,255,.28), inset 0 0 0 1px rgba(255,255,255,.12), 0 14px 30px rgba(15,40,25,.3)'; }
    if (front && v === 'glass') { Object.assign(front.style, { background: dark ? 'rgba(20,40,29,.62)' : 'rgba(255,253,246,.72)', backdropFilter: 'blur(16px) saturate(1.3)', border: dark ? '1px solid rgba(255,255,255,.2)' : '1px solid rgba(255,255,255,.85)' });
      front.querySelectorAll('*').forEach(k => k.style.color = dark ? '#eef5ef' : '#173826'); }
  }, dark);
  const sfx = dark ? '-dark' : '';
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.screenshot({ path: `${out}/${name}${sfx}.png` });
  if (clicks) { console.log(name, mode, 'popup', await p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map(d => { const r = d.getBoundingClientRect(); return Math.round(r.top) + '/' + Math.round(r.height) + ' vis=' + getComputedStyle(d).visibility; }).join(', '))); await b.close(); return; }
  if (H > 844 * 1.4) {
    await p.evaluate((y) => window.scrollTo(0, y), Math.round((H - 844) / 2)); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/${name}${sfx}-middle.png` });
    await p.evaluate((y) => window.scrollTo(0, y), H); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/${name}${sfx}-end.png` });
  } else if (H > 900) { await p.evaluate((y) => window.scrollTo(0, y), H); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/${name}${sfx}-end.png` }); }
  console.log(name, mode, 'height', H);
  await b.close();
})();
