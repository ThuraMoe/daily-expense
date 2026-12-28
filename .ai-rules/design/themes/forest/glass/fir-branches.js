// Forest (light): clear, full-colour fir branches with pine cones tucked into card corners, running off the card edge.
// Drawn in SVG: brown stems, layered green needles (dark under, light on top), optional pine cone. No fading.
(() => {
let s = 1; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const greens = ['#3f6b4a', '#4f7d58', '#5f8f66', '#79a57c', '#93b892'];
function branch(out, x0, y0, ang, L, bend, needle) {
  const pts = []; for (let i = 0; i <= 36; i++) { const t = i / 36, a = ang + bend * t; pts.push([x0 + Math.cos(a) * L * t, y0 + Math.sin(a) * L * t, a]); }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`; for (const p of pts) d += ` L${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  out.stem.push(`<path d="${d}" stroke="#7a5a3c" stroke-width="${(L / 90).toFixed(2)}"/>`);
  for (let layer = 0; layer < 2; layer++) for (let i = 1; i < pts.length; i++) { const [x, y, a] = pts[i], t = i / 36, nl = needle * (1 - t * .5) * (.8 + rnd() * .35) * (layer ? .85 : 1);
    for (const k of [-1, 1]) { const na = a + k * (0.7 + rnd() * .3 + layer * .15); const c = greens[Math.min(4, layer * 2 + Math.floor(rnd() * 3))];
      out.needle[layer].push(`<path stroke="${c}" d="M${x.toFixed(1)},${y.toFixed(1)} q${(Math.cos(na - k * .2) * nl * .5).toFixed(1)},${(Math.sin(na - k * .2) * nl * .5).toFixed(1)} ${(Math.cos(na) * nl).toFixed(1)},${(Math.sin(na) * nl).toFixed(1)}"/>`); } }
  return pts;
}
function cone(x, y, r, rot) { // small brown pine cone: overlapping scales
  let g = `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot})">`;
  for (let row = 0; row < 6; row++) { const yy = -r * 1.1 + row * r * .42, w = r * (0.55 + Math.sin((row + .5) / 6 * Math.PI) * .45), n = row % 2 ? 2 : 3;
    for (let j = 0; j < n; j++) { const xx = (j - (n - 1) / 2) * w * .7; g += `<ellipse cx="${xx.toFixed(1)}" cy="${yy.toFixed(1)}" rx="${(w * .42).toFixed(1)}" ry="${(r * .3).toFixed(1)}" fill="${['#8a5a33', '#9b6a3e', '#7a4c2a'][(row + j) % 3]}" stroke="#5c3a1f" stroke-width="${(r / 14).toFixed(2)}"/>`; } }
  return g + `<path d="M0,${(-r * 1.3).toFixed(1)} l0,${(-r * .4).toFixed(1)}" stroke="#6b4a2c" stroke-width="${(r / 8).toFixed(2)}"/></g>`;
}
// one corner spray: 2–3 branches fanning from the corner, maybe a cone
window.firSpray = (seed, size, withCone) => {
  s = seed * 7919 + 1; const out = { stem: [], needle: [[], []] }; const W = size, H = size;
  const n = 3 + (rnd() > .5 ? 1 : 0);
  for (let i = 0; i < n; i++) { const a = -0.35 - i * (1.0 / (n - 1)) - rnd() * .1; const L = size * (.92 - Math.abs(i - (n - 1) / 2) * .12);
    const pts = branch(out, W * .03, H * .97, a, L, (i % 2 ? -1 : 1) * (.15 + rnd() * .15), size * .17);
    const [bx, by, ba] = pts[14 + Math.floor(rnd() * 6)]; branch(out, bx, by, ba + (i % 2 ? .6 : -.6), L * .42, .15, size * .13); }
  const c = withCone ? cone(W * .22, H * .72, size * .09, -25 + rnd() * 30) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" stroke-linecap="round" stroke-width="${(size / 150).toFixed(2)}"><g>${out.needle[0].join('')}${out.stem.join('')}${out.needle[1].join('')}${c}</g></svg>`;
};
// put sprays into corners of a card; corner: tl,tr,bl,br. Runs off the card edge; content stays above.
window.placeSprays = (card, list, seed, root = card) => {
  if (!card) return; if (getComputedStyle(card).position === 'static') card.style.position = 'relative'; card.style.overflow = 'hidden';
  for (const ch of [...card.children]) { if (getComputedStyle(ch).position === 'static') ch.style.position = 'relative'; ch.style.zIndex = 1; }
  list.forEach(([c, size, withCone], i) => {
    const d = document.createElement('div'); d.className = 'fx-spray';
    const rot = { bl: 0, br: 0, tr: 0, tl: 0 }[c];
    const sx = (c === 'br' || c === 'tr') ? -1 : 1, sy = (c === 'tl' || c === 'tr') ? -1 : 1;
    const off = -size * .22;
    const pos = (c[0] === 't' ? `top:${off}px;` : `bottom:${off}px;`) + (c[1] === 'l' ? `left:${off}px;` : `right:${off}px;`);
    d.style.cssText = `position:absolute;${pos}width:${size}px;height:${size}px;pointer-events:none;z-index:0;transform:scale(${sx},${sy}) rotate(${rot}deg);`;
    card.insertBefore(d, card.firstChild);
    const cr = card.getBoundingClientRect(), obs = [];
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) obs.push(q); }
    for (const e of root.querySelectorAll('svg, button, input, img, canvas')) if (!e.closest('.fx-spray')) obs.push(e.getBoundingClientRect());
    for (let sz = size; sz >= size * .45; sz *= .9) {
      const off = -sz * .2; d.style.width = d.style.height = sz + 'px';
      d.style.top = d.style.bottom = d.style.left = d.style.right = '';
      d.style[c[0] === 't' ? 'top' : 'bottom'] = off + 'px'; d.style[c[1] === 'l' ? 'left' : 'right'] = off + 'px';
      d.innerHTML = window.firSpray(seed + i * 31, sz, withCone);
      const g = d.querySelector('g').getBoundingClientRect();
      const v = { l: Math.max(g.left, cr.left), t: Math.max(g.top, cr.top), r: Math.min(g.right, cr.right), b: Math.min(g.bottom, cr.bottom) };
      if (!obs.some(o => o.width && o.left < v.r + 3 && o.right > v.l - 3 && o.top < v.b + 3 && o.bottom > v.t - 3)) return;
    }
    d.remove();
  });
};
})();
