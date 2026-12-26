// Forest theme: a low, soft moss cushion in one bottom corner of each card, with a ladybug or butterfly (fireflies in dark).
// Like real cushion moss: many tiny star-shaped tufts packed tight, pale yellow-green tips, a few dew drops.
// Each card gets its own canvas. The cushion's height follows the free space above the bottom edge,
// so it never covers text, numbers or icons. Light: fresh lime moss. Dark: deep moonlit moss and a firefly or two.
window.forestGrass = (cards, dark) => {
  cards.forEach((c, idx) => {
    const r = c.getBoundingClientRect(); const W = Math.round(r.width);
    const maxH = r.width > 200 ? 30 : 22;
    const obs = [...c.querySelectorAll('*')].filter(e => e.tagName !== 'CANVAS' && ((e.children.length === 0 && e.textContent.trim()) || e.tagName === 'svg' || e.tagName === 'IMG'
      || (getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)' && e.getBoundingClientRect().width * e.getBoundingClientRect().height < r.width * r.height * .3)))
      .map(e => e.getBoundingClientRect()).filter(q => q.width > 0 && q.top < r.bottom - 1);
    // every bit of text, even text that sits beside a child element
    const tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let tn; while ((tn = tw.nextNode())) { if (!tn.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(tn); for (const q of rg.getClientRects()) if (q.width > 0) obs.push(q); }
    // free height per column, then the minimum over a window so leaning blades never reach text
    const free = []; for (let x = 0; x < W; x++) { const X = r.left + x; const b = obs.filter(q => q.left - 6 <= X && q.right + 6 >= X).reduce((m, q) => Math.max(m, q.bottom), r.top); free.push(Math.max(0, Math.min(maxH + 12, r.bottom - b - 6))); }
    const lim = free.map((_, x) => { let m = maxH + 12; for (let k = Math.max(0, x - 10); k <= Math.min(W - 1, x + 10); k++) m = Math.min(m, free[k]); return m; });
    if (Math.max(...lim) < 8) return;
    const S = 3, H = maxH + 14, cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
    cv.style.cssText = `position:absolute;left:0;bottom:0;width:${W}px;height:${H}px;pointer-events:none;z-index:2`;
    const g = cv.getContext('2d'); g.scale(S, S);
    let sd = 101 + idx * 977; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
    const L = (x) => lim[Math.max(0, Math.min(W - 1, Math.round(x)))];
    // one bottom corner per card: the one with more empty space (random when both are equally free)
    const pw = Math.max(64, Math.min(170, W * (.34 + rnd() * .16)));
    const roomAt = (sd2) => { let m = 0; for (let x = 0; x < pw; x++) m += Math.min(maxH, L(sd2 ? W - 1 - x : x)); return m / pw; };
    const rL = roomAt(0), rR = roomAt(1); let side = Math.abs(rL - rR) < 2 ? (rnd() < .5 ? 0 : 1) : (rR > rL ? 1 : 0); if (roomAt(side) < 8) return; // the emptier corner wins
    const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
    const env = (x) => { const d = side ? W - x : x; if (d >= pw) return 0; return Math.pow(Math.cos(d / pw * Math.PI / 2), .7); };
    const top = (x) => Math.min(L(x), maxH * env(x) * (.7 + .16 * Math.sin(x / 13 + ph[0]) + .1 * Math.sin(x / 6 + ph[1]) + .04 * Math.sin(x / 3 + ph[2])));
    const pal = dark
      ? { ground: '#050f09', rows: [['#0c2014', '#1b4228'], ['#112a19', '#285c38'], ['#16341f', '#3d7a4c']], dew: 'rgba(190,225,205,.3)' }
      : { ground: '#1f3d1a', rows: [['#1f4020', '#46703a'], ['#2f5a28', '#5f8c46'], ['#3a6c30', '#7ea45c']], dew: 'rgba(255,255,255,.75)' };
    // dark base so the tufts read as one soft cushion
    g.fillStyle = pal.ground; g.globalAlpha = dark ? .9 : .55; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 1) g.lineTo(x, H - Math.max(0, top(x) - 3)); g.lineTo(W, H); g.fill(); g.globalAlpha = 1;
    // one moss tuft: short pointed leaves fanning up and out like a little star
    const tuft = (cx, cy, s, c0, c1) => { const n = 7 + (rnd() * 4 | 0);
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - .5) * 2.6 + (rnd() - .5) * .35, l = s * (.7 + rnd() * .5), w = s * .22;
        const tx = cx + Math.cos(a) * l, ty = cy + Math.sin(a) * l, nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
        const gg = g.createLinearGradient(cx, cy, tx, ty); gg.addColorStop(0, c0); gg.addColorStop(1, c1); g.fillStyle = gg;
        g.beginPath(); g.moveTo(cx + nx, cy + ny); g.quadraticCurveTo(cx + Math.cos(a) * l * .5 + nx * .8, cy + Math.sin(a) * l * .5 + ny * .8, tx, ty);
        g.quadraticCurveTo(cx + Math.cos(a) * l * .5 - nx * .8, cy + Math.sin(a) * l * .5 - ny * .8, cx - nx, cy - ny); g.fill(); }
      // a pale heart in the middle of the star
      g.fillStyle = c1; g.globalAlpha = .7; g.beginPath(); g.arc(cx, cy - s * .15, s * .16, 0, 7); g.fill(); g.globalAlpha = 1; };
    // rows from the back (top of the cushion) to the front (card edge), packed tight
    for (let y = H - maxH; y <= H + 2; y += 3) { for (let x = -2 + rnd() * 3; x < W + 3; x += 3.4 + rnd() * 1.8) {
      const t = top(x); if (H - y > t - 1.5) continue; const depth = Math.min(1, (H - y) / Math.max(4, t)); // 1 = back, 0 = front
      const ri = depth > .66 ? 0 : depth > .33 ? 1 : 2; const [c0, c1] = pal.rows[ri]; const s = 4.6 + rnd() * 1.8 + (1 - depth) * .8;
      tuft(x + (rnd() - .5), y + (rnd() - .5), s, c0, c1); } }
    // a few dew drops / glints
    for (let i = 0; i < W * .12; i++) { const x = rnd() * W, t = top(x); if (t < 6) continue; const y = H - rnd() * (t - 2);
      g.fillStyle = pal.dew; g.beginPath(); g.arc(x, y, .45 + rnd() * .35, 0, 7); g.fill(); }
    // a little life near the moss: light = a ladybug on the moss or a small butterfly just above it; dark = fireflies
    const cx0 = side ? W - pw * (.2 + rnd() * .3) : pw * (.2 + rnd() * .3), tc = top(cx0);
    const firefly = (x, y) => { const fg = g.createRadialGradient(x, y, 0, x, y, 5); fg.addColorStop(0, 'rgba(247,226,122,.55)'); fg.addColorStop(1, 'rgba(247,226,122,0)'); g.fillStyle = fg; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = '#fff3a8'; g.beginPath(); g.arc(x, y, 1.1, 0, 7); g.fill(); };
    const ladybug = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1.3, 1.3); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(0, -2.4, 1.1, 0, 7); g.fill();
      const lg = g.createRadialGradient(-.6, -.6, .2, 0, 0, 2.4); lg.addColorStop(0, '#ff6a4d'); lg.addColorStop(1, '#b8231a'); g.fillStyle = lg; g.beginPath(); g.ellipse(0, 0, 2, 2.4, 0, 0, 7); g.fill();
      g.strokeStyle = '#1a1a1a'; g.lineWidth = .3; g.beginPath(); g.moveTo(0, -2.2); g.lineTo(0, 2.3); g.stroke(); g.fillStyle = '#1a1a1a'; for (const [dx, dy] of [[-1, -.6], [1, -.6], [-.9, 1], [.9, 1]]) { g.beginPath(); g.arc(dx, dy, .4, 0, 7); g.fill(); } g.restore(); };
    const butterfly = (x, y, a, col) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1.5, 1.5);
      for (const k of [-1, 1]) { g.fillStyle = col[0]; g.beginPath(); g.ellipse(k * 2.6, -1.4, 2.8, 2, k * -.5, 0, 7); g.fill(); g.fillStyle = col[1]; g.beginPath(); g.ellipse(k * 1.9, 1.5, 1.8, 1.4, k * .5, 0, 7); g.fill();
        g.fillStyle = 'rgba(60,40,20,.5)'; g.beginPath(); g.arc(k * 3.4, -2, .45, 0, 7); g.fill(); }
      g.strokeStyle = '#3a2a1a'; g.lineWidth = .7; g.beginPath(); g.moveTo(0, -2.4); g.lineTo(0, 2.6); g.stroke(); g.lineWidth = .3; g.beginPath(); g.moveTo(0, -2.4); g.quadraticCurveTo(-.6, -4, -1.4, -4.6); g.moveTo(0, -2.4); g.quadraticCurveTo(.6, -4, 1.4, -4.6); g.stroke(); g.restore(); };
    if (dark) { for (let i = 0; i < (r.width > 200 ? 2 : 1); i++) { const x = side ? W - pw * (.15 + rnd() * .6) : pw * (.15 + rnd() * .6); const t = top(x); if (t < 8) continue; firefly(x, Math.max(5, H - t - 2 - rnd() * 4)); } }
    else { const pick = (idx * 5 + 1) % 3; // 0 ladybug, 1 butterfly, 2 both on wide cards
      if ((pick === 0 || pick === 2) && tc > 8) ladybug(cx0, H - tc + 2.5, (rnd() - .5) * 1.2);
      if (pick !== 0 || r.width > 200) { const bx = side ? W - pw * (.45 + rnd() * .3) : pw * (.45 + rnd() * .3), room = L(bx);
        if (room >= top(bx) + 13) butterfly(bx, Math.max(8, H - Math.min(room - 7, top(bx) + 11)), (rnd() - .5) * .8, rnd() < .5 ? ['#e9a23b', '#c97a26'] : ['#d98a3a', '#a85f22']); } }
    if (getComputedStyle(c).position === 'static') c.style.position = 'relative'; c.style.overflow = 'hidden'; c.appendChild(cv);
  });
};
