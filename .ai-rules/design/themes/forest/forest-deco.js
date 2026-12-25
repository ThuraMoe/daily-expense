// Builds Forest decoration SVGs (node side). Exports deco(dark) -> { cat, stat }.
module.exports = (ic, dark) => {
  const W = 358, H = 120; let q = 5; const r = () => { q = (q * 16807) % 2147483647; return (q - 1) / 2147483646; };
  const g = dark ? ['#1d5a37', '#24703f', '#2e8a4c', '#3a9d58'] : ['#3f9d5c', '#57b36f', '#6cc383', '#2f8a4c'];
  let grass = ''; for (let i = 0; i < 120; i++) { const x = r() * W, h = 10 + r() * 22, lean = (r() - 0.5) * 12; grass += `<path d="M${x.toFixed(1)} ${H} q${(lean / 2).toFixed(1)} ${(-h / 2).toFixed(1)} ${lean.toFixed(1)} ${(-h).toFixed(1)}" stroke="${g[i % 4]}" stroke-width="${(1.4 + r()).toFixed(1)}" fill="none" stroke-linecap="round"/>`; }
  const dim = dark ? ' style="filter:brightness(.75) saturate(.9)"' : '';
  const fade = dark ? ['#17211c', '#1a2a20'] : ['#ffffff', '#eef8f1'];
  const cat = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;bottom:0;pointer-events:none;display:block">
    <defs><linearGradient id="mfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fade[0]}" stop-opacity="0"/><stop offset="1" stop-color="${fade[1]}"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#mfade)"/>
    <path d="M0 ${H - 16} Q${W * 0.3} ${H - 30} ${W * 0.6} ${H - 18} T${W} ${H - 24} V${H} H0Z" fill="${dark ? '#1f4a30' : '#bfe5cb'}"/>
    <g${dim}>${ic('deciduous-tree', W - 74, H - 84, 66)}${ic('evergreen-tree', W - 118, H - 66, 46)}${ic('evergreen-tree', 6, H - 52, 34)}</g>
    ${grass}
    <g${dim}>${ic('tulip', 44, H - 34, 22)}${ic('blossom', 92, H - 26, 18)}${ic('hibiscus', 150, H - 30, 20)}${ic('tulip', 196, H - 28, 18)}${ic('blossom', 222, H - 22, 16)}${ic('four-leaf-clover', 120, H - 22, 16)}${ic('mushroom', 262, H - 22, 16)}${ic('herb', 300, H - 26, 20)}</g>
    ${dark ? '' : ic('butterfly', 236, H - 82, 22, 'transform="rotate(-12 247 ' + (H - 71) + ')"')}${ic('lady-beetle', 70, H - 20, 12)}</svg>`;
  const birds = `<g stroke="${dark ? '#9fc2ae' : '#3f6b55'}" fill="none" stroke-linecap="round"><path d="M10 26q6-5 12 0q6-5 12 0" stroke-width="2"/><path d="M40 12q4-3 8 0q4-3 8 0" stroke-width="1.6"/><path d="M58 30q3-2.5 6 0q3-2.5 6 0" stroke-width="1.4"/></g>`;
  const top = `<svg width="150" height="70" viewBox="0 0 150 70" style="position:absolute;right:0;top:0;pointer-events:none;display:block;z-index:2">${dark ? '' : birds + ic('butterfly', 104, 8, 28, 'transform="rotate(14 118 22)"') + ic('leaf-fluttering-in-wind', 76, 30, 22)}</svg>`;
  const stat = (k) => `<svg width="56" height="44" viewBox="0 0 56 44" style="position:absolute;right:4px;bottom:2px;pointer-events:none;display:block"><g${dim}>${k ? ic('seedling', 24, 10, 28) : ic('herb', 22, 8, 30)}${k ? ic('blossom', 8, 26, 14) : ic('tulip', 6, 22, 18)}</g></svg>`;
  return { cat, top, stat0: stat(0), stat1: stat(1) };
};
