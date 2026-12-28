// Realistic firework: tapered glowing streaks that droop a little, sparkle trails, a soft halo.
let FW = 0;
const fw = (x, y, r, o = 1, col = '#ffb43a', n = 26, seed = 3, tip = '#fff4cf') => {
  const id = 'fw' + (++FW); let sd = seed * 9301 + FW * 49297; const rn = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  let defs = `<filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${(r / 14).toFixed(2)}"/></filter>
<radialGradient id="${id}h"><stop offset="0" stop-color="${col}" stop-opacity=".45"/><stop offset=".5" stop-color="${col}" stop-opacity=".12"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`;
  let rays = '', dots = '';
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rn() * 0.18; const L = r * (0.55 + rn() * 0.45); const r1 = r * (0.18 + rn() * 0.16);
    const g = r * 0.16 * (L / r) ** 2; // gravity droop at the tip
    const ex = Math.cos(a) * L, ey = Math.sin(a) * L + g, mx = Math.cos(a) * L * 0.6, my = Math.sin(a) * L * 0.6 + g * 0.3;
    const gid = `${id}r${k}`;
    defs += `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(Math.sin(a) * r1).toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset=".55" stop-color="${col}" stop-opacity=".75"/><stop offset="1" stop-color="${tip}"/></linearGradient>`;
    rays += `<path d="M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="url(#${gid})" stroke-width="${(r / 34 + rn() * r / 60).toFixed(2)}" fill="none" stroke-linecap="round"/>`;
    dots += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${(r / 60 + rn() * r / 70).toFixed(2)}" fill="${tip}"/>`;
    for (let t = 0; t < 2; t++) { const f = 1.06 + rn() * 0.2; dots += `<circle cx="${(Math.cos(a) * L * f).toFixed(1)}" cy="${(Math.sin(a) * L * f + g * f * f + rn() * r * 0.06).toFixed(1)}" r="${(r / 90 + rn() * r / 80).toFixed(2)}" fill="${col}" opacity="${(0.4 + rn() * 0.5).toFixed(2)}"/>`; }
  }
  return `<g transform="translate(${x} ${y})" opacity="${o}"><defs>${defs}</defs><circle r="${(r * 1.15).toFixed(1)}" fill="url(#${id}h)"/>
<g filter="url(#${id}b)" opacity=".55">${rays}</g>${rays}${dots}<circle r="${(r / 18).toFixed(1)}" fill="${tip}" opacity=".9"/></g>`;
};
module.exports = { fw };
