// Forest theme mockup for any page except Home (light or dark): draws the theme over the real page on the test server.
// Same forest background, colors and corner moss as Home; selected pills in theme green; dark: fireflies behind the cards.
// Needs: npm run test:server (port 5199), Playwright, and the PNGs from gen-forest.cjs / gen-deco.cjs.
// Usage (from this folder): node page.cjs <route> <light|dark> <name> [moss|critters]    e.g. node page.cjs /history dark history
// Writes <name>.png (top), <name>-middle.png and <name>-end.png when the page is long (dark: <name>-dark*.png).
const { chromium } = require('playwright');
const D = __dirname + '/';
const [route = '/history', mode = 'light', name = 'history', deco = 'moss'] = process.argv.slice(2); const dark = mode === 'dark'; // deco: moss | critters (birds on card tops, bugs inside, no moss)
const img = (f, w) => `<img src="data:image/png;base64,${require('fs').readFileSync(D + f).toString('base64')}" style="display:block;${w ? 'width:' + w + 'px' : 'width:100%;height:100%;object-fit:cover;object-position:top'}">`;
const scene = img(dark ? 'forest-bg-dark.png' : 'forest-bg-light.png');
// dark: many fireflies drifting among the trees, behind the cards (so never over text)
let flies = ''; if (dark) { let q = 29; const r = () => { q = (q * 16807) % 2147483647; return (q - 1) / 2147483646; };
  for (let i = 0; i < 46; i++) { const x = r() * 390, y = 60 + Math.pow(r(), .8) * 760, s = .8 + r() * 1.3, a = .45 + r() * .5;
    flies += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s * 5).toFixed(1)}" fill="url(#ff)" opacity="${a.toFixed(2)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" fill="#fff6b8" opacity="${Math.min(1, a + .2).toFixed(2)}"/>`; }
  flies = `<svg viewBox="0 0 390 844" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%"><defs><radialGradient id="ff"><stop offset="0" stop-color="#f4e27a" stop-opacity=".75"/><stop offset=".4" stop-color="#d8e070" stop-opacity=".25"/><stop offset="1" stop-color="#d8e070" stop-opacity="0"/></radialGradient></defs>${flies}</svg>`; }
const css = dark ? `
.dark{--blue:#2e7a52;--link:#8cc9a3;--highlight:#17281e;--avatar:#17281e;--avatar-foreground:#9ed6b2;
 --money-gradient:linear-gradient(130deg,#2c6a48 0%,#18412d 48%,#0c2519 100%);--money-behind-1:#10301f;--money-behind-2:#091d13;
 --page:transparent;--panel:#0b140e;--card:#0c1610;--border:#213328;--glow-phone:transparent;--glow-main:transparent;--chart-5:#6fb98a;}
#fx-scene{position:fixed;inset:0;z-index:0;pointer-events:none} body,#root{background:#0a130d}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}` : `
:root{--blue:#1f5a3c;--link:#1d5638;--highlight:#e3ece6;--avatar:#dde8e0;--avatar-foreground:#1d5638;
 --money-gradient:linear-gradient(130deg,#2f6c4a 0%,#1b4732 48%,#0e2a1d 100%);--money-behind-1:#14382a;--money-behind-2:#0b2419;
 --glow-phone:transparent;--glow-main:transparent;--page:transparent;--chart-2:#4f9a6c;}
#fx-scene{position:fixed;inset:0;z-index:0;pointer-events:none} body,#root{background:#7d9585}
main{position:relative} main > *:not(#fx-scene){position:relative;z-index:1}`;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' });
  const p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await p.goto('http://localhost:5199' + route); await p.waitForTimeout(5000);
  await p.addStyleTag({ content: css });
  await p.evaluate(([s, dark, top, flies]) => {
    const m = document.querySelector('main'); const d = document.createElement('div'); d.id = 'fx-scene'; d.innerHTML = s + flies; m.prepend(d);
    // page titles sitting on the forest (not inside cards)
    for (const h of document.querySelectorAll('main h1, main h2')) { if (!h.offsetParent) continue; let inCard = false; for (let e = h.parentElement; e && e !== m; e = e.parentElement) if (getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)') { inCard = true; break; } if (!inCard) h.style.color = dark ? '#e6efe8' : '#13281b'; }
    const blues = /rgb\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255|154, 163, 255)\)/, blueSh = /rgba?\((27, 43, 255|20, 38, 245|43, 98, 255|77, 91, 255)/g;
    for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e);
      if (blues.test(cs.color)) e.style.color = dark ? '#8cc9a3' : '#1d5638';
      if (blues.test(cs.backgroundColor)) e.style.backgroundColor = dark ? '#2e7a52' : '#1f5a3c';
      if (blueSh.test(cs.boxShadow)) e.style.boxShadow = cs.boxShadow.replace(blueSh, dark ? 'rgba(0, 0, 0' : 'rgba(10, 30, 20'); }

    // selected pills (Month, All) in the theme green instead of black / white
    for (const bt of document.querySelectorAll('main button')) { if (!bt.offsetParent) continue; const bg = getComputedStyle(bt).backgroundColor; const t = bt.textContent.trim();
      if ((!dark && /^rgb\((1[0-9]|2[0-9]|[0-9]), (1[0-9]|2[0-9]|[0-9]), (1[0-9]|2[0-9]|[0-9])\)$/.test(bg)) || (dark && /^rgb\(2[3-5][0-9], 2[3-5][0-9], 2[3-5][0-9]\)$/.test(bg) && t.length < 14)) { bt.style.background = dark ? '#2e7a52' : '#1f5a3c'; bt.style.color = '#fff'; for (const k of bt.querySelectorAll('*')) { k.style.color = '#fff'; if (getComputedStyle(k).backgroundColor !== 'rgba(0, 0, 0, 0)' && k.getBoundingClientRect().width < 14) k.style.background = '#fff'; } } }
    // small hint text sitting straight on the forest: keep it readable
    for (const e of document.querySelectorAll('main p, main span, main div')) { if (!e.offsetParent || e.children.length > 2 || !/Swipe a row/.test(e.textContent) || e.textContent.length > 80) continue; e.style.color = dark ? '#cfe0d4' : '#f2f6f3'; e.style.textShadow = '0 1px 3px rgba(0,0,0,.65)'; for (const k of e.querySelectorAll('*')) k.style.color = e.style.color; }
    // light: section titles and notes lower down sit on the dark trees; give them a soft frosted backdrop so they stay readable
    if (!dark) { const first = [...m.querySelectorAll('h1, h2')].find(e => e.offsetParent);
      for (const e of m.querySelectorAll('h2, h3, p, div, span')) { if (!e.offsetParent || e.children.length || !e.textContent.trim() || e === first || e.closest('button, a') || e.getBoundingClientRect().top < 360) continue;
        let inCard = false; for (let a = e.parentElement; a && a !== m; a = a.parentElement) if (getComputedStyle(a).backgroundColor !== 'rgba(0, 0, 0, 0)') { inCard = true; break; } if (inCard || /Swipe a row/.test(e.textContent)) continue;
        const big = parseFloat(getComputedStyle(e).fontSize) > 17; const t = document.createElement('span'); t.textContent = e.textContent;
        t.style.cssText = `background:rgba(241,245,242,.84);backdrop-filter:blur(6px);-webkit-box-decoration-break:clone;box-decoration-break:clone;border-radius:${big ? 10 : 8}px;padding:${big ? '1px 10px' : '2px 8px'};margin-left:${big ? -10 : -8}px;color:${big ? '#13281b' : '#3d4f44'}`;
        e.textContent = ''; e.appendChild(t); } }
    // the Themes & Color row shows the chosen theme: Forest, with green swatches
    for (const e of m.querySelectorAll('*')) { if (e.children.length || e.textContent.trim() !== 'Themes & Color' || !e.offsetParent) continue;
      let row = e; while (row && row.getBoundingClientRect().width < 280) row = row.parentElement; if (!row) continue;
      { const tw = document.createTreeWalker(row, NodeFilter.SHOW_TEXT); let t; while ((t = tw.nextNode())) if (t.textContent.trim() === 'Color') t.textContent = t.textContent.replace('Color', 'Forest'); }
      for (const k of row.querySelectorAll('*')) {
        const q = k.getBoundingClientRect(); if (q.width > 4 && q.width < 18 && q.height < 18 && getComputedStyle(k).backgroundColor !== 'rgba(0, 0, 0, 0)') k.style.backgroundColor = k.previousElementSibling ? '#6fae7f' : '#1f5a3c'; } }
    // a little room under the last list card so the moss has somewhere to grow (like the Christmas garland)
    const lists = [...m.querySelectorAll('section')].filter(e => e.offsetParent && e.getBoundingClientRect().height > 300); const last = lists[lists.length - 1];
    if (last) last.style.paddingBottom = (parseFloat(getComputedStyle(last).paddingBottom) + 26) + 'px';
    // light: the far flock and butterflies in the empty space right of the first title
    if (!dark) { const h = [...document.querySelectorAll('main h1, main h2')].find(e => e.offsetParent); if (h) { const rg = document.createRange(); rg.selectNodeContents(h); const tr = rg.getBoundingClientRect(), mr = m.getBoundingClientRect();
      const busy = [...m.querySelectorAll('button, a, svg')].some(e => { const q = e.getBoundingClientRect(); return e.offsetParent && q.right > mr.right - 160 && q.bottom > tr.top - 60 && q.top < tr.bottom + 10; }); if (mr.right - tr.right > 150 && !busy) { const x = document.createElement('div'); x.style.cssText = `position:absolute;right:8px;top:${tr.top - mr.top - 60}px;z-index:2;pointer-events:none`; x.innerHTML = top; m.appendChild(x); } } }
  }, [scene, dark, img('forest-deco-top.png', 150), flies]);
  await p.addScriptTag({ path: D + 'forest-moss.js' }); await p.addScriptTag({ path: D + 'forest-bugs.js' });
  await p.evaluate(([dark, deco]) => {
    const cards = [...document.querySelectorAll('main *')].filter(e => { if (!e.offsetParent) return false; const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      return parseFloat(cs.borderTopLeftRadius) >= 14 && r.width >= 100 && r.height >= 70 && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundImage === 'none'; });
    const top = cards.filter(c => !cards.some(o => o !== c && o.contains(c)));
    // busy cards (Compare's category cards: a "Total" with month bars) get a forest bug instead of moss
    const busy = (c) => [...c.querySelectorAll('*')].some(e => e.children.length === 0 && /^Total$/.test(e.textContent.trim()));
    if (deco === 'critters') { window.forestBugs(top, dark); window.forestBirds(top, dark); }
    else { window.forestGrass(top.filter(c => !busy(c)), dark); window.forestBugs(top.filter(busy), dark); }
  }, [dark, deco]);
  await p.waitForTimeout(400);
  const sfx = dark ? '-dark' : '';
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.screenshot({ path: `${D}${name}${sfx}.png` });
  if (H > 844 * 1.4) {
    await p.evaluate((y) => window.scrollTo(0, y), Math.round((H - 844) / 2)); await p.waitForTimeout(300); await p.screenshot({ path: `${D}${name}${sfx}-middle.png` });
    await p.evaluate((y) => window.scrollTo(0, y), H); await p.waitForTimeout(300); await p.screenshot({ path: `${D}${name}${sfx}-end.png` });
  } else if (H > 900) { await p.evaluate((y) => window.scrollTo(0, y), H); await p.waitForTimeout(300); await p.screenshot({ path: `${D}${name}${sfx}-end.png` }); }
  console.log('height', H);
  await b.close();
})();
