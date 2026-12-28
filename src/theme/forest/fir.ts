/**
 * Forest theme artwork: full-colour fir sprays (brown stems, layered green needles,
 * sometimes a small pine cone) for card corners. Ported from the approved mockup script
 * `.ai-rules/design/themes/forest/glass/fir-branches.js`. Plain SVG strings, made only
 * from numbers and fixed colours (no user text).
 */

/** Needle greens, darkest first. */
const GREENS = ["#3f6b4a", "#4f7d58", "#5f8f66", "#79a57c", "#93b892"];

/** A drawn spray: its SVG and the box its strokes cover (SVG units, 0…size). */
export interface FirSpray {
  svg: string;
  box: { left: number; top: number; right: number; bottom: number };
}

/**
 * makeRandom
 *
 * A small seeded random number source, so a spray looks the same on every render.
 *
 * @param {number} seed - Any whole number.
 * @returns {() => number} Numbers from 0 to 1.
 */
function makeRandom(seed: number): () => number {
  let s = Math.abs(Math.round(seed)) % 2147483646 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * firSpray
 *
 * One corner spray: 3 or 4 branches fanning up and to the right from the bottom-left
 * corner of a size × size box, each with a side twig, and maybe a pine cone. Flip it
 * with CSS to fit other corners.
 *
 * @param {number} seed - Changes the shape.
 * @param {number} size - Width and height of the box (px).
 * @param {boolean} withCone - Add a small pine cone.
 * @returns {FirSpray} The SVG and the box its strokes cover.
 */
export function firSpray(seed: number, size: number, withCone: boolean): FirSpray {
  const rnd = makeRandom(seed * 7919 + 1);
  const stems: string[] = [];
  const needles: string[][] = [[], []];
  const box = { left: size, top: size, right: 0, bottom: 0 };
  const grow = (x: number, y: number) => {
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  };

  // One branch: a gently bending stem with two layers of needles on both sides.
  const branch = (x0: number, y0: number, ang: number, L: number, bend: number, needle: number) => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 36; i++) {
      const t = i / 36;
      const a = ang + bend * t;
      pts.push([x0 + Math.cos(a) * L * t, y0 + Math.sin(a) * L * t, a]);
    }
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (const p of pts) d += ` L${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    stems.push(`<path d="${d}" stroke="#7a5a3c" stroke-width="${(L / 90).toFixed(2)}"/>`);
    for (let layer = 0; layer < 2; layer++)
      for (let i = 1; i < pts.length; i++) {
        const [x, y, a] = pts[i];
        const t = i / 36;
        const nl = needle * (1 - t * 0.5) * (0.8 + rnd() * 0.35) * (layer ? 0.85 : 1);
        for (const k of [-1, 1]) {
          const na = a + k * (0.7 + rnd() * 0.3 + layer * 0.15);
          const c = GREENS[Math.min(4, layer * 2 + Math.floor(rnd() * 3))];
          const ex = Math.cos(na) * nl;
          const ey = Math.sin(na) * nl;
          needles[layer].push(
            `<path stroke="${c}" d="M${x.toFixed(1)},${y.toFixed(1)} q${(Math.cos(na - k * 0.2) * nl * 0.5).toFixed(1)},${(
              Math.sin(na - k * 0.2) * nl * 0.5
            ).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}"/>`
          );
          grow(x, y);
          grow(x + ex, y + ey);
        }
      }
    return pts;
  };

  // A small brown pine cone of overlapping scales.
  const cone = (x: number, y: number, r: number, rot: number) => {
    let g = `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)})">`;
    for (let row = 0; row < 6; row++) {
      const yy = -r * 1.1 + row * r * 0.42;
      const w = r * (0.55 + Math.sin(((row + 0.5) / 6) * Math.PI) * 0.45);
      const n = row % 2 ? 2 : 3;
      for (let j = 0; j < n; j++) {
        const xx = (j - (n - 1) / 2) * w * 0.7;
        g += `<ellipse cx="${xx.toFixed(1)}" cy="${yy.toFixed(1)}" rx="${(w * 0.42).toFixed(1)}" ry="${(r * 0.3).toFixed(1)}" fill="${
          ["#8a5a33", "#9b6a3e", "#7a4c2a"][(row + j) % 3]
        }" stroke="#5c3a1f" stroke-width="${(r / 14).toFixed(2)}"/>`;
      }
    }
    grow(x - r * 1.8, y - r * 1.8);
    grow(x + r * 1.8, y + r * 1.8);
    return g + `<path d="M0,${(-r * 1.3).toFixed(1)} l0,${(-r * 0.4).toFixed(1)}" stroke="#6b4a2c" stroke-width="${(r / 8).toFixed(2)}"/></g>`;
  };

  const n = 3 + (rnd() > 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const a = -0.35 - i * (1.0 / (n - 1)) - rnd() * 0.1;
    const L = size * (0.92 - Math.abs(i - (n - 1) / 2) * 0.12);
    const pts = branch(size * 0.03, size * 0.97, a, L, (i % 2 ? -1 : 1) * (0.15 + rnd() * 0.15), size * 0.17);
    const [bx, by, ba] = pts[14 + Math.floor(rnd() * 6)];
    branch(bx, by, ba + (i % 2 ? 0.6 : -0.6), L * 0.42, 0.15, size * 0.13);
  }
  const c = withCone ? cone(size * 0.22, size * 0.72, size * 0.09, -25 + rnd() * 30) : "";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" ` +
    `stroke-linecap="round" stroke-width="${(size / 150).toFixed(2)}"><g>${needles[0].join("")}${stems.join("")}${needles[1].join("")}${c}</g></svg>`;
  return { svg, box };
}
