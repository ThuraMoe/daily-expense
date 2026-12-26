// Forest theme: paints the page background, a photo-like misty deep-green fir forest, on a canvas.
//   forest-bg-light.png (foggy daylight canopy), forest-bg-dark.png (night corridor of firs).
// Run: node .ai-rules/design/themes/forest/gen-forest.cjs  (from this folder; writes the PNGs here)
const { chromium } = require('playwright');
const paint = (dark) => {
  const W = 780, H = 1688; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  let sd = dark ? 7 : 5; const r = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
  // Feathery fir: trunk + boughs made of many fine needle strokes, drooping at the tips.
  // Feathery fir: trunk + boughs made of many fine needle strokes (batched into 3 paths), drooping at the tips.
  const fir = (c, x, base, h, col, wide = 0.2) => { const top = base - h; c.strokeStyle = col; c.lineCap = 'round';
    const P0 = new Path2D(), P1 = new Path2D(), P2 = new Path2D(); P0.moveTo(x, base); P0.lineTo(x, top);
    const step = Math.max(2, h / 70);
    for (let y = top + step; y < base - h * 0.04; y += step * (0.6 + r() * 0.8)) { const t = (y - top) / h;
      for (const dir of [-1, 1]) { const len = h * wide * Math.pow(t, 0.8) * (0.45 + r() * 0.7); if (len < 1) continue;
        const droop = len * (0.25 + r() * 0.3); P1.moveTo(x, y); P1.quadraticCurveTo(x + dir * len * 0.6, y + droop * 0.15, x + dir * len, y + droop);
        const n = Math.max(3, Math.round(len / 2.2));
        for (let k = 1; k <= n; k++) { const s = k / n; const bx = x + dir * len * s, by = y + droop * s * s; const nl = (1 - s * 0.5) * len * 0.22 * (0.5 + r());
          P2.moveTo(bx, by); P2.lineTo(bx + dir * nl * 0.4, by + nl); P2.moveTo(bx, by); P2.lineTo(bx - dir * nl * 0.2, by + nl * 0.9); } } }
    c.lineWidth = Math.max(1, h * 0.012); c.stroke(P0); c.lineWidth = Math.max(0.8, h * 0.006); c.stroke(P1); c.lineWidth = Math.max(0.6, h * 0.0035); c.stroke(P2); };
  const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d');
  const layer = (n, yMin, yMax, hMin, hMax, col, blur, wide) => { o.clearRect(0, 0, W, H);
    const items = []; for (let i = 0; i < n; i++) items.push([r() * (W + 80) - 40, yMin + r() * (yMax - yMin), hMin + r() * (hMax - hMin)]);
    items.sort((a, b) => a[1] - b[1]).forEach(([x, b, h]) => fir(o, x, b, h, col, wide));
    g.filter = blur ? `blur(${blur}px)` : 'none'; g.drawImage(off, 0, 0); g.filter = 'none'; };
  const fog = (y0, y1, color, a) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, `rgba(${color},0)`); gr.addColorStop(.5, `rgba(${color},${a})`); gr.addColorStop(1, `rgba(${color},0)`); g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); };
  // Soft noise for a photographic grain.
  const grain = (a) => { const id = g.getImageData(0, 0, W, H), d = id.data; for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * a; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(id, 0, 0); };
  if (!dark) {
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#f2f4f1'); sky.addColorStop(.3, '#e6ebe6'); sky.addColorStop(.7, '#b9c7bd'); sky.addColorStop(1, '#7d9585'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const F = '#eef1ed', fogc = '238,241,237';
    const L = [[70, 480, 640, 80, 150, '#16301f', .86, 5], [70, 620, 800, 120, 220, '#16301f', .74, 4], [60, 780, 980, 170, 300, '#16301f', .6, 3],
               [55, 960, 1180, 240, 400, '#132a1c', .45, 2], [45, 1150, 1400, 330, 520, '#10251a', .28, 1.2], [36, 1380, 1650, 450, 700, '#0d2016', .12, .5], [26, 1620, 1800, 600, 900, '#0b1b12', 0, 0]];
    L.forEach(([n, a, b, h0, h1, c, t, bl], i) => { layer(n, a, b, h0, h1, mix(c, F, t), bl, 0.18); fog(a - 160, b + 40, fogc, Math.max(0, t - 0.05)); });
    fog(0, 700, fogc, .7); grain(10);
  } else {
    // Night: moonlit mist glowing behind the top rows, fir layers getting darker toward the bottom.
    const sky = g.createRadialGradient(W * 0.5, 560, 30, W * 0.5, 620, 1300); sky.addColorStop(0, '#a9bfae'); sky.addColorStop(.25, '#6c8a74'); sky.addColorStop(.6, '#22382a'); sky.addColorStop(1, '#0a130d'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const F = '#7d9784', fogc = '125,151,132';
    const L = [[70, 560, 720, 90, 170, '#0b160f', .72, 4], [70, 700, 880, 140, 250, '#0b160f', .56, 3], [60, 860, 1060, 200, 340, '#0a140d', .4, 2.2],
               [55, 1040, 1260, 270, 440, '#09120c', .26, 1.5], [45, 1240, 1480, 360, 560, '#08100a', .14, 1], [34, 1460, 1720, 480, 760, '#060c08', .05, .5], [24, 1680, 1820, 640, 960, '#050a06', 0, 0]];
    L.forEach(([n, a, b, h0, h1, c, t, bl]) => { layer(n, a, b, h0, h1, mix(c, F, t), bl, 0.18); fog(a - 160, b + 40, fogc, Math.max(0, t - 0.08) * 0.8); });
    const top = g.createLinearGradient(0, 0, 0, 640); top.addColorStop(0, 'rgba(6,12,8,.85)'); top.addColorStop(1, 'rgba(6,12,8,0)'); g.fillStyle = top; g.fillRect(0, 0, W, 640);
    // Fireflies: still, soft yellow-green glows scattered through the trees (no animation).
    for (let i = 0; i < 40; i++) { const top = i < 6; const x = top ? 590 + r() * 170 : r() * W, y = top ? 210 + r() * 110 : 560 + r() * 1050, far = r() < .45, s = far ? .9 : 1.2 + r() * .8, a = (far ? .22 : .35) + r() * .2;
      g.filter = far ? 'blur(1.2px)' : 'none'; const gl = g.createRadialGradient(x, y, 0, x, y, s * 6); gl.addColorStop(0, `rgba(205,220,140,${a * .55})`); gl.addColorStop(1, 'rgba(190,210,120,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(x, y, s * 6, 0, 7); g.fill(); g.fillStyle = `rgba(228,236,180,${a + .15})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.filter = 'none'; }
    grain(12);
  }
  return cv.toDataURL('image/png');
};
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  for (const dark of [false, true]) { const url = await p.evaluate(paint, dark); require('fs').writeFileSync(`forest-bg-${dark ? 'dark' : 'light'}.png`, Buffer.from(url.split(',')[1], 'base64')); }
  await b.close(); })();
