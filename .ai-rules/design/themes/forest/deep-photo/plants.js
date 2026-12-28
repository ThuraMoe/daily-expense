// Forest theme: small photo plant cut-outs in the empty bottom corner of each card.
// Size is 15–22% of the card width (smaller only when the corner is tight); never over text, numbers, charts, buttons or rows.
window.forestPlants = (jobs, dark) => {
  const out = [];
  for (const j of jobs) {
    const c = j.card; if (!c) continue; const r = c.getBoundingClientRect();
    const obs = [...c.querySelectorAll('svg,img,button,input,canvas,a')].map(e => e.getBoundingClientRect());
    for (const e of c.querySelectorAll('*')) { if (e.tagName === 'IMG' && e.dataset.plant) continue; const cs = getComputedStyle(e), q = e.getBoundingClientRect();
      if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && q.width * q.height < r.width * r.height * .5 && q.width > 0) obs.push(q);
      if (parseFloat(cs.borderBottomWidth) > 0 && q.width > r.width * .6) obs.push({ left: q.left, right: q.right, top: q.bottom - 1, bottom: q.bottom + 1 }); }
    const tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let tn; while ((tn = tw.nextNode())) { if (!tn.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(tn); for (const q of rg.getClientRects()) if (q.width > 0) obs.push(q); }
    const hit = (L, T, R, B) => obs.some(q => q.width !== 0 && L < q.right + 5 && R > q.left - 5 && T < q.bottom + 5 && B > q.top - 5);
    let done = false;
    for (const side of j.sides) { for (let f = j.max; f >= j.min && !done; f -= .01) {
      const w = r.width * f, h = w * j.aspect, sink = 0;
      const ins = Math.max(8, parseFloat(getComputedStyle(c).borderBottomRightRadius) * .38); // whole plant sits inside the card, clear of the rounded corner
      const R = side === 'right' ? r.right - ins : r.left + ins + w, L = R - w, B = r.bottom - ins * .7, T = B - h;
      // the plant's far top corner is empty in the picture: test a box trimmed on the inner side
      const box = [L, T, R, B];
      if (hit(...box)) continue;
      const im = document.createElement('img'); im.src = j.src; im.dataset.plant = 1;
      im.style.cssText = `position:absolute;${side}:${ins}px;bottom:${ins * .7}px;width:${w}px;pointer-events:none;z-index:1;` +
        (side === 'left' ? 'transform:scaleX(-1);' : '') + (dark ? 'filter:brightness(.58) saturate(.8) contrast(1.05);opacity:.92;' : 'filter:saturate(.78) brightness(.97);');
      if (getComputedStyle(c).position === 'static') c.style.position = 'relative'; c.appendChild(im);

      out.push(j.name + ' ' + side + ' ' + Math.round(f * 100) + '%'); done = true; } if (done) break; }
    if (!done) out.push(j.name + ' skipped');
  }
  return out;
};
