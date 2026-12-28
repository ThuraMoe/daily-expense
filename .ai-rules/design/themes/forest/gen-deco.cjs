// Forest theme: paints the decorations as transparent PNGs, in the same painted style as the forest background.
//   forest-deco-top.png       light: a far flock of birds and two butterflies for the empty space right of the title
//   forest-deco-card.png      light: a dead branch with two songbirds and butterflies (By category card, top right)
//   forest-deco-card-dark.png dark: the same branch with two owls with glowing eyes and dim fireflies
// Run: node .ai-rules/design/themes/forest/gen-deco.cjs  (from this folder; writes the PNGs here)
const { chromium } = require('playwright');
const paint = (kind) => {
  const S = 2; let sd = 17; const r = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w * S; c.height = h * S; const g = c.getContext('2d'); g.scale(S, S); return [c, g]; };
  const fir = (g, x, base, h, col, wide = 0.2) => { const top = base - h; g.strokeStyle = col; g.lineCap = 'round';
    const P0 = new Path2D(), P1 = new Path2D(), P2 = new Path2D(); P0.moveTo(x, base); P0.lineTo(x, top); const step = Math.max(1.2, h / 60);
    for (let y = top + step; y < base - h * 0.04; y += step * (0.6 + r() * 0.8)) { const t = (y - top) / h;
      for (const dir of [-1, 1]) { const len = h * wide * Math.pow(t, 0.8) * (0.45 + r() * 0.7); if (len < .6) continue; const droop = len * (0.25 + r() * 0.3);
        P1.moveTo(x, y); P1.quadraticCurveTo(x + dir * len * 0.6, y + droop * 0.15, x + dir * len, y + droop); const n = Math.max(3, Math.round(len / 1.4));
        for (let k = 1; k <= n; k++) { const s = k / n; const bx = x + dir * len * s, by = y + droop * s * s; const nl = (1 - s * 0.5) * len * 0.24 * (0.5 + r());
          P2.moveTo(bx, by); P2.lineTo(bx + dir * nl * 0.4, by + nl); P2.moveTo(bx, by); P2.lineTo(bx - dir * nl * 0.2, by + nl * 0.9); } } }
    g.lineWidth = Math.max(.6, h * 0.014); g.stroke(P0); g.lineWidth = Math.max(.5, h * 0.007); g.stroke(P1); g.lineWidth = Math.max(.4, h * 0.004); g.stroke(P2); };
  // Muted butterfly seen a little from above: soft brown wings with a dusty ochre center.
  const butterfly = (g, x, y, s, rot, dark) => { g.save(); g.translate(x, y); g.rotate(rot);
    const wing = (sx, sy, rx, ry, a) => { const gr = g.createRadialGradient(sx * .4, sy * .4, 0, sx, sy, Math.max(rx, ry) * 1.2);
      gr.addColorStop(0, dark ? '#6b5a3c' : '#c79a5a'); gr.addColorStop(.6, dark ? '#3a3022' : '#8a5a2e'); gr.addColorStop(1, dark ? '#1c1710' : '#3b2a1c');
      g.fillStyle = gr; g.beginPath(); g.ellipse(sx, sy, rx, ry, a, 0, 7); g.fill(); };
    wing(-s * .55, -s * .35, s * .62, s * .42, -.5); wing(s * .55, -s * .35, s * .62, s * .42, .5); wing(-s * .4, s * .3, s * .38, s * .3, .4); wing(s * .4, s * .3, s * .38, s * .3, -.4);
    g.fillStyle = 'rgba(245,235,215,.55)'; [[-.8, -.5], [.8, -.5]].forEach(([a, b]) => { g.beginPath(); g.arc(a * s, b * s, s * .07, 0, 7); g.fill(); });
    g.strokeStyle = '#231a12'; g.lineWidth = s * .12; g.beginPath(); g.moveTo(0, -s * .55); g.lineTo(0, s * .55); g.stroke();
    g.lineWidth = s * .04; g.beginPath(); g.moveTo(0, -s * .55); g.quadraticCurveTo(-s * .1, -s * .9, -s * .25, -s * 1); g.moveTo(0, -s * .55); g.quadraticCurveTo(s * .1, -s * .9, s * .25, -s * 1); g.stroke(); g.restore(); };
  // Small songbird perched, facing left (dir -1) or right (1): soft olive-brown with a warm buff breast.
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
  // Owl perched on a branch: dark plumage, pale face disc, glowing amber eyes.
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
  // A loose flock of small birds gliding through the mist.
  const flock = (g, pts) => pts.forEach(([x, y, s, a]) => { g.strokeStyle = `rgba(70,88,78,${a})`; g.lineWidth = s * .16; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - s, y - s * .25); g.quadraticCurveTo(x - s * .45, y - s * .55, x, y); g.quadraticCurveTo(x + s * .45, y - s * .55, x + s, y - s * .25); g.stroke(); });
  // Broken dead branch coming in from the right edge, with small twigs and a few fir tufts.
  const branch = (g, x0, y0, x1, y1, dark) => { const c = dark ? '#3b342a' : '#5a4a3a', hi = dark ? '#52493a' : '#8a7764';
    g.lineCap = 'round'; for (const [w, col, dy] of [[5, c, 0], [1.6, hi, -1.6]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0 + dy); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 6 + dy, x1, y1 + dy); g.stroke(); }
    g.strokeStyle = c; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 3, y1 - 2); g.lineTo(x1 - 5, y1 + 1); g.stroke();   // broken tip
    g.lineWidth = 1.4; [[.35, -14, -12], [.62, -8, -15], [.8, 10, -9]].forEach(([t, dx, dy]) => { const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t - 4 * Math.sin(Math.PI * t);
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + dx, py + dy); g.stroke(); });
    [[.2, 16], [.45, 12]].forEach(([t, h]) => { const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t - 4 * Math.sin(Math.PI * t); fir(g, px, py + h * 0.55, h, dark ? '#2a4434' : '#3f5f49', 0.5); }); };
  let c, g;
  if (kind === 'top') { [c, g] = mk(150, 120);
    g.filter = 'blur(.5px)'; flock(g, [[118, 30, 5, .35], [134, 40, 4, .3], [104, 46, 4.2, .32], [126, 56, 3.4, .26], [140, 24, 3, .22], [92, 34, 3, .24]]); g.filter = 'none';
    flock(g, [[70, 58, 8, .75], [96, 70, 6.5, .65]]);
    butterfly(g, 60, 98, 6.5, -.35, false); butterfly(g, 118, 92, 5, .3, false);
  } else { const dark = kind === 'card-dark'; [c, g] = mk(170, 78);
    branch(g, 172, 46, 64, 40, dark);
    if (!dark) { bird(g, 104, 31, 11, -1, false); bird(g, 132, 33, 9.5, 1, false); butterfly(g, 40, 22, 6.5, -.4, false); butterfly(g, 18, 46, 4.5, .35, false); }
    else { owl(g, 104, 34, 13); owl(g, 136, 36, 10.5);
      for (const [x, y, a] of [[40, 30, .5], [76, 16, .35], [150, 20, .4]]) { const gl = g.createRadialGradient(x, y, 0, x, y, 9); gl.addColorStop(0, `rgba(214,226,150,${a})`); gl.addColorStop(1, 'rgba(214,226,150,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = `rgba(236,240,196,${a + .25})`; g.beginPath(); g.arc(x, y, 1, 0, 7); g.fill(); } } }
  return c.toDataURL('image/png');
};
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  for (const k of ['top', 'card', 'card-dark']) { const u = await p.evaluate(paint, k); require('fs').writeFileSync(`forest-deco-${k}.png`, Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); })();
