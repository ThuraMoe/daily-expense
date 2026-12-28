// Forest theme: small forest bugs resting in an empty spot of a card (used instead of moss on busy cards,
// e.g. Compare's category cards). Light: ladybug, green beetle, butterfly, moth, dragonfly, caterpillar, snail, ant.
// Dark: fireflies and a pale moth. Each bug is a tiny canvas placed where nothing else is (text, icons, bars),
// so it never covers anything. Not every card gets one. Also forestBirds (below): birds perched on card tops.
window.forestBugs = (cards, dark) => {
  let sd = 4242; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const kinds = dark ? ['firefly', 'firefly', 'moth', 'fireflies'] : ['ladybug', 'beetle', 'butterfly', 'moth', 'dragonfly', 'caterpillar', 'snail', 'ant'];
  let ki = Math.floor(rnd() * kinds.length); const used = [];
  const paint = (g, kind) => { // drawn in a 24 x 20 box, centre (12, 10)
    g.lineCap = 'round'; g.lineJoin = 'round';
    const legs = (x, y, n, sp, len, col) => { g.strokeStyle = col; g.lineWidth = .5; for (let i = 0; i < n; i++) for (const k of [-1, 1]) { const yy = y + (i - (n - 1) / 2) * sp; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + k * len * .6, yy - .6, x + k * len, yy + .8 + i * .3); g.stroke(); } };
    if (kind === 'ladybug') { g.translate(12, 10); g.rotate(-.5); legs(0, .5, 3, 1.6, 4, '#1a1a1a'); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(0, -3.2, 1.6, 0, 7); g.fill();
      const lg = g.createRadialGradient(-1, -1, .3, 0, 0, 3.4); lg.addColorStop(0, '#ff7158'); lg.addColorStop(1, '#b1231a'); g.fillStyle = lg; g.beginPath(); g.ellipse(0, .4, 2.9, 3.4, 0, 0, 7); g.fill();
      g.strokeStyle = '#1a1a1a'; g.lineWidth = .4; g.beginPath(); g.moveTo(0, -2.8); g.lineTo(0, 3.7); g.stroke(); g.fillStyle = '#1a1a1a'; for (const [x, y] of [[-1.5, -.6], [1.5, -.6], [-1.4, 1.8], [1.4, 1.8], [0, 3]]) { g.beginPath(); g.arc(x, y, .55, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-1.2, -1.2, .8, .5, -.6, 0, 7); g.fill(); }
    else if (kind === 'beetle') { g.translate(12, 10); g.rotate(.6); legs(0, .8, 3, 1.8, 4.5, '#24301f'); g.strokeStyle = '#24301f'; g.lineWidth = .45; g.beginPath(); g.moveTo(-.6, -4.6); g.quadraticCurveTo(-1.6, -6.6, -2.8, -7); g.moveTo(.6, -4.6); g.quadraticCurveTo(1.6, -6.6, 2.8, -7); g.stroke();
      g.fillStyle = '#20331f'; g.beginPath(); g.ellipse(0, -3.6, 1.6, 1.3, 0, 0, 7); g.fill();
      const bg = g.createLinearGradient(-3, -2, 3, 5); bg.addColorStop(0, '#3f7a3a'); bg.addColorStop(.5, '#1e4a2a'); bg.addColorStop(1, '#14301e'); g.fillStyle = bg; g.beginPath(); g.ellipse(0, 1.2, 2.8, 4, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(10,25,15,.7)'; g.lineWidth = .35; g.beginPath(); g.moveTo(0, -2.6); g.lineTo(0, 5.1); g.stroke(); g.fillStyle = 'rgba(190,240,190,.45)'; g.beginPath(); g.ellipse(-1.1, -.4, .6, 1.6, .2, 0, 7); g.fill(); }
    else if (kind === 'butterfly' || kind === 'moth') { const c = kind === 'moth' ? (dark ? ['#bfb8a2', '#8f8874', 'rgba(255,250,230,.2)'] : ['#d9ccaa', '#b3a37e', 'rgba(120,100,70,.35)']) : ['#e39b3e', '#b8692a', 'rgba(70,40,15,.55)'];
      g.translate(12, 11); g.rotate(rnd() - .5);
      for (const k of [-1, 1]) { g.fillStyle = c[0]; g.beginPath(); g.ellipse(k * 4, -2, 4.3, 3, k * -.45, 0, 7); g.fill(); g.fillStyle = c[1]; g.beginPath(); g.ellipse(k * 2.8, 2.2, 2.6, 2.1, k * .5, 0, 7); g.fill();
        g.fillStyle = c[2]; g.beginPath(); g.arc(k * 5.3, -2.8, .7, 0, 7); g.fill(); if (kind === 'butterfly') { g.fillStyle = 'rgba(255,240,210,.8)'; g.beginPath(); g.arc(k * 6.4, -3.6, .45, 0, 7); g.fill(); } }
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -3.4); g.lineTo(0, 3.8); g.stroke(); g.lineWidth = .4; g.beginPath(); g.moveTo(0, -3.4); g.quadraticCurveTo(-.8, -5.6, -2, -6.4); g.moveTo(0, -3.4); g.quadraticCurveTo(.8, -5.6, 2, -6.4); g.stroke(); }
    else if (kind === 'dragonfly') { g.translate(12, 10); g.rotate(-.25);
      g.fillStyle = 'rgba(200,225,235,.55)'; g.strokeStyle = 'rgba(90,120,130,.55)'; g.lineWidth = .3; for (const [y, l, a] of [[-2, 8.5, -.12], [.2, 7.5, .14]]) for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * l / 2 + k * .6, y, l / 2, 1.3, k * a, 0, 7); g.fill(); g.stroke(); }
      const bd = g.createLinearGradient(0, -4, 0, 9); bd.addColorStop(0, '#2f6b5c'); bd.addColorStop(1, '#1d4a5a'); g.strokeStyle = bd; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, -1.5); g.lineTo(0, 9); g.stroke(); g.fillStyle = '#2f6b5c'; g.beginPath(); g.ellipse(0, -2.6, 1.3, 1.6, 0, 0, 7); g.fill(); g.fillStyle = '#1d3a33'; g.beginPath(); g.arc(-.8, -4, .8, 0, 7); g.arc(.8, -4, .8, 0, 7); g.fill(); }
    else if (kind === 'caterpillar') { for (let i = 0; i < 7; i++) { const x = 4 + i * 2.5, y = 12 - Math.sin(i / 6 * Math.PI) * 4; const cg = g.createRadialGradient(x - .6, y - .8, .2, x, y, 2); cg.addColorStop(0, '#a9cf62'); cg.addColorStop(1, '#4f7f2c'); g.fillStyle = cg; g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill();
        g.strokeStyle = '#3a5a20'; g.lineWidth = .4; g.beginPath(); g.moveTo(x, y + 1.8); g.lineTo(x, y + 2.8); g.stroke(); }
      g.fillStyle = '#3b5a22'; g.beginPath(); g.arc(21.4, 11.4, 2, 0, 7); g.fill(); g.strokeStyle = '#3b5a22'; g.lineWidth = .4; g.beginPath(); g.moveTo(21.4, 9.6); g.lineTo(22.6, 7.8); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(22, 11, .45, 0, 7); g.fill(); }
    else if (kind === 'snail') { g.fillStyle = '#c8b89a'; g.beginPath(); g.moveTo(3, 15); g.quadraticCurveTo(12, 16.6, 21, 15.2); g.quadraticCurveTo(22, 12.6, 20.4, 11); g.quadraticCurveTo(18, 13.6, 8, 14); g.closePath(); g.fill();
      g.strokeStyle = '#8f7f62'; g.lineWidth = .4; g.beginPath(); g.moveTo(20.4, 11); g.lineTo(21.6, 7.6); g.moveTo(19.8, 11.2); g.lineTo(19.6, 8); g.stroke(); g.fillStyle = '#5a4a32'; g.beginPath(); g.arc(21.6, 7.6, .5, 0, 7); g.arc(19.6, 8, .45, 0, 7); g.fill();
      const sg = g.createRadialGradient(10, 8, .5, 11, 9.5, 6); sg.addColorStop(0, '#e2b77a'); sg.addColorStop(.6, '#a8713c'); sg.addColorStop(1, '#6e4524'); g.fillStyle = sg; g.beginPath(); g.arc(11, 9.6, 5.4, 0, 7); g.fill();
      g.strokeStyle = 'rgba(70,40,20,.75)'; g.lineWidth = .55; g.beginPath(); for (let t = 0; t < 12.5; t += .2) { const rr = .3 + t * .4, x = 11 + Math.cos(t) * rr, y = 9.6 + Math.sin(t) * rr; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    else if (kind === 'ant') { g.translate(12, 10); g.rotate(1.2); legs(-.2, .2, 3, 1.3, 4, '#2a1d14'); g.fillStyle = '#2f2016';
      g.beginPath(); g.ellipse(0, -4, 1.3, 1.2, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, -.6, .9, 1.6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 3.6, 1.8, 2.6, 0, 0, 7); g.fill();
      g.strokeStyle = '#2f2016'; g.lineWidth = .4; g.beginPath(); g.moveTo(-.5, -5); g.quadraticCurveTo(-1.8, -6.4, -2.6, -6); g.moveTo(.5, -5); g.quadraticCurveTo(1.8, -6.4, 2.6, -6); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-.6, 2.6, .5, 1, 0, 0, 7); g.fill(); }
    else { const fly = (x, y, s) => { const fg = g.createRadialGradient(x, y, 0, x, y, 5 * s); fg.addColorStop(0, 'rgba(247,226,122,.6)'); fg.addColorStop(1, 'rgba(247,226,122,0)'); g.fillStyle = fg; g.beginPath(); g.arc(x, y, 5 * s, 0, 7); g.fill(); g.fillStyle = '#fff3a8'; g.beginPath(); g.arc(x, y, 1.1 * s, 0, 7); g.fill(); };
      if (kind === 'fireflies') { fly(6, 12, .9); fly(14, 6, 1.1); fly(20, 14, .8); } else fly(12, 10, 1.2); }
  };
  cards.forEach((c, idx) => {
    if (rnd() < .3) return; // not every card
    const r = c.getBoundingClientRect(); const K = 1.3, BW = Math.round(24 * K), BH = Math.round(20 * K), pad = 5;
    const obs = [...c.querySelectorAll('*')].filter(e => e.tagName !== 'CANVAS' && (e.tagName === 'svg' || e.tagName === 'IMG'
      || (getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)' && e.getBoundingClientRect().width * e.getBoundingClientRect().height < r.width * r.height * .3))).map(e => e.getBoundingClientRect()).filter(q => q.width > 0);
    // text by its real glyph boxes (a title's element can be much wider than its words)
    const tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let tn; while ((tn = tw.nextNode())) { if (!tn.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(tn); for (const q of rg.getClientRects()) if (q.width > 0) obs.push(q); }
    const spots = []; for (let y = r.top + 10; y + BH < r.bottom - 10; y += 3) for (let x = r.left + 14; x + BW < r.right - 14; x += 3) {
      if (!obs.some(q => x < q.right + pad && x + BW > q.left - pad && y < q.bottom + pad && y + BH > q.top - pad)) spots.push([x, y]); }
    if (!spots.length) return;
    // a different part of the card each time: spots are grouped into a 3 x 3 grid of zones,
    // and each card uses a zone the previous cards did not, picked at random
    const zone = ([x, y]) => Math.min(2, Math.floor((y - r.top) / r.height * 3)) * 3 + Math.min(2, Math.floor((x - r.left) / r.width * 3));
    const zones = {}; for (const sp of spots) (zones[zone(sp)] = zones[zone(sp)] || []).push(sp);
    let keys = Object.keys(zones).filter(z => !used.includes(+z)); if (!keys.length) { used.length = 0; keys = Object.keys(zones); }
    const zk = keys[Math.floor(rnd() * keys.length)]; used.push(+zk); if (used.length > 4) used.shift(); const pool = zones[zk];
    const [x, y] = pool[Math.floor(rnd() * pool.length)]; const kind = kinds[ki++ % kinds.length];
    const S = 3, cv = document.createElement('canvas'); cv.width = BW * S; cv.height = BH * S; const g = cv.getContext('2d'); g.scale(S * K, S * K); paint(g, kind);
    cv.style.cssText = `position:absolute;left:${x - r.left}px;top:${y - r.top}px;width:${BW}px;height:${BH}px;pointer-events:none;z-index:2`;
    if (getComputedStyle(c).position === 'static') c.style.position = 'relative'; c.appendChild(cv);
  });
};

// Birds perched on the top edge of a card (light: small songbirds; dark: owls with glowing eyes).
// A bird only goes where the space above the card is free (no section label, no other card), every other card.
window.forestBirds = (cards, dark) => {
  let sd = 777; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const bird = (g, x, y, s, dir, dark) => { g.save(); g.translate(x, y); g.scale(dir * s / 10, s / 10);
    const back = dark ? '#34403a' : '#4a4a3c', belly = dark ? '#5a5444' : '#b58d63';
    g.fillStyle = back; g.beginPath(); g.moveTo(6, -3); g.lineTo(17, 5); g.lineTo(15, 7); g.lineTo(5, 2); g.fill();           // tail
    g.beginPath(); g.ellipse(0, -2, 8.5, 5.6, -.35, 0, 7); g.fill();                                                          // body
    const bg = g.createLinearGradient(0, -2, -3, 5); bg.addColorStop(0, back); bg.addColorStop(1, belly); g.fillStyle = bg;
    g.beginPath(); g.ellipse(-2.5, 0, 6, 4.2, -.2, 0, 7); g.fill();                                                           // breast
    g.fillStyle = back; g.beginPath(); g.arc(-7, -6.5, 4, 0, 7); g.fill();                                                    // head
    g.fillStyle = dark ? '#2d2a22' : '#c99b6a'; g.beginPath(); g.arc(-8.6, -5, 2, 0, 7); g.fill();                            // cheek
    g.fillStyle = '#2a2219'; g.beginPath(); g.moveTo(-10.6, -7); g.lineTo(-14, -6); g.lineTo(-10.6, -5.2); g.fill();           // beak
    g.fillStyle = '#0d0b08'; g.beginPath(); g.arc(-8, -7.4, .8, 0, 7); g.fill();                                              // eye
    g.strokeStyle = dark ? '#121611' : '#2f2b22'; g.lineWidth = .9; g.beginPath(); g.moveTo(2, -4.5); g.quadraticCurveTo(-1, -1, 4, 1.5); g.stroke(); // wing line
    g.strokeStyle = '#3a3026'; g.lineWidth = .8; g.beginPath(); g.moveTo(-1, 3); g.lineTo(-1.5, 6.5); g.moveTo(1.5, 3); g.lineTo(1.5, 6.5); g.stroke(); g.restore(); };
  const owl = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s / 10, s / 10);
    const bd = g.createLinearGradient(0, -16, 0, 6); bd.addColorStop(0, '#4b4638'); bd.addColorStop(1, '#2c2a22'); g.fillStyle = bd;
    g.beginPath(); g.moveTo(0, -17); g.bezierCurveTo(9, -17, 10, -6, 8, 2); g.bezierCurveTo(6, 7, -6, 7, -8, 2); g.bezierCurveTo(-10, -6, -9, -17, 0, -17); g.fill();
    g.beginPath(); g.moveTo(-7, -14); g.lineTo(-8.5, -20); g.lineTo(-3.5, -16); g.moveTo(7, -14); g.lineTo(8.5, -20); g.lineTo(3.5, -16); g.fill();          // ear tufts
    g.fillStyle = '#6b6450'; g.beginPath(); g.ellipse(-3.4, -11, 3.6, 3.4, 0, 0, 7); g.ellipse(3.4, -11, 3.6, 3.4, 0, 0, 7); g.fill();                       // face disc
    g.strokeStyle = 'rgba(120,110,85,.6)'; g.lineWidth = .5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-4 + i * 1.6, -3); g.lineTo(-4.6 + i * 1.6, 1); g.stroke(); } // breast streaks
    for (const ex of [-3.4, 3.4]) { const gl = g.createRadialGradient(ex, -11, 0, ex, -11, 7); gl.addColorStop(0, 'rgba(255,214,90,.75)'); gl.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = gl; g.beginPath(); g.arc(ex, -11, 7, 0, 7); g.fill();
      g.fillStyle = '#ffcf4a'; g.beginPath(); g.arc(ex, -11, 2.1, 0, 7); g.fill(); g.fillStyle = '#1a1206'; g.beginPath(); g.arc(ex, -11, 1, 0, 7); g.fill(); g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(ex + .6, -11.7, .45, 0, 7); g.fill(); }
    g.fillStyle = '#c9a24a'; g.beginPath(); g.moveTo(-1, -9.2); g.lineTo(1, -9.2); g.lineTo(0, -7); g.fill();                                                   // beak
    g.strokeStyle = '#8a7a50'; g.lineWidth = .8; for (const fx of [-2.5, 2.5]) { g.beginPath(); g.moveTo(fx - 1, 6); g.lineTo(fx - 1.2, 8); g.moveTo(fx + 1, 6); g.lineTo(fx + 1.2, 8); g.stroke(); } g.restore(); };
  const all = [...document.querySelectorAll('main *')].filter(e => e.offsetParent && e.children.length === 0 && e.textContent.trim()).map(e => { const rg = document.createRange(); rg.selectNodeContents(e); return rg.getBoundingClientRect(); })
    .concat([...document.querySelectorAll('main button, main a, main svg, main input')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect()));
  const boxes = cards.map(c => c.getBoundingClientRect());
  const pick = rnd() < .5 ? 0 : 1; // every other card, starting with the first or the second
  cards.forEach((c, idx) => { if (idx % 2 !== pick) return;
    const r = c.getBoundingClientRect(); const W = 44, H = dark ? 38 : 32;
    const tries = []; for (let k = 0; k < 24; k++) tries.push(r.left + 24 + rnd() * (r.width - 48 - W));
    const x = tries.find(x => { const y0 = r.top - H, y1 = r.top; return !all.some(q => q.right > x - 4 && q.left < x + W + 4 && q.bottom > y0 + 4 && q.top < y1) && !boxes.some((b, j) => j !== idx && b.right > x && b.left < x + W && b.bottom > y0 && b.top < y1); });
    if (x === undefined) return;
    const S = 3, cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const g = cv.getContext('2d'); g.scale(S, S); g.lineCap = 'round';
    if (dark) owl(g, W / 2, H - 9.5, 11); else { const two = rnd() < .35; bird(g, two ? W / 2 - 8 : W / 2, H - 7.2, 11, rnd() < .5 ? 1 : -1, false); if (two) bird(g, W / 2 + 11, H - 6.6, 9, -1, false); }
    cv.style.cssText = `position:absolute;left:${x - r.left}px;top:${-H + 2}px;width:${W}px;height:${H}px;pointer-events:none;z-index:3`;
    if (getComputedStyle(c).position === 'static') c.style.position = 'relative'; c.style.overflow = 'visible'; c.appendChild(cv);
  });
};
