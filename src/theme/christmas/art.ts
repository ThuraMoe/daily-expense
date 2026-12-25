/**
 * Christmas artwork as SVG markup, ported from the approved mockup scripts in
 * `.ai-rules/design/themes/christmas/mockup-*.cjs` (same shapes, colors and numbers).
 * Every builder is deterministic: random-looking parts use a seeded generator, so the
 * art is the same on every render. Gradients (`url(#xm-…)`) are defined once in
 * <ChristmasDefs> (src/components/theme/ChristmasDefs.tsx).
 */

/**
 * seeded
 *
 * A small seeded random generator (Park–Miller), as in the mockups.
 *
 * @param {number} seed - Start value (any positive whole number).
 * @returns {() => number} A function returning numbers from 0 to 1.
 */
export function seeded(seed: number): () => number {
  let s = Math.max(1, Math.floor(Math.abs(seed)) % 2147483646);
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * hashSeed
 *
 * Turns a text (for example a record id) into a seed, so decoration is random per row
 * but stays the same on every render.
 *
 * @param {string} text - Any text.
 * @returns {number} A positive whole number.
 */
export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 2147483646 || 7;
}

/** Number to short text for SVG paths. */
const f = (n: number) => n.toFixed(1);

const GREENS = ["#173d22", "#1f4d2b", "#2d6a3a", "#245a31", "#3b7a45"];

/**
 * branch
 *
 * A pine branch: a brown twig with needles on both sides.
 *
 * @param {() => number} R - Seeded random.
 * @param {number} x - Start x.
 * @param {number} y - Start y.
 * @param {number} ang - Direction in degrees.
 * @param {number} len - Length.
 * @param {number} k - Scale of needles and twig.
 * @returns {string} SVG markup.
 */
export function branch(R: () => number, x: number, y: number, ang: number, len: number, k = 1): string {
  const rad = (ang * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  let o = `<path d="M${x} ${y} q${f((dx * len) / 2 - dy * 6)} ${f((dy * len) / 2 + dx * 6)} ${f(dx * len)} ${f(dy * len)}" stroke="#4a3322" stroke-width="${f(1.6 * k)}" fill="none"/>`;
  for (let t = 0; t < len; t += 2.2 * k) {
    const px = x + dx * t;
    const py = y + dy * t;
    const nl = (13 - (t / len) * 6) * k * (0.8 + R() * 0.4);
    for (const sgn of [-1, 1]) {
      const na = rad + sgn * (0.75 + R() * 0.35);
      o += `<line x1="${f(px)}" y1="${f(py)}" x2="${f(px + Math.cos(na) * nl)}" y2="${f(py + Math.sin(na) * nl)}" stroke="${GREENS[Math.floor(R() * 5)]}" stroke-width="${(1.3 * k).toFixed(2)}" stroke-linecap="round"/>`;
    }
  }
  return o;
}

/**
 * berries
 *
 * A cluster of four red berries.
 *
 * @param {number} x - Center x.
 * @param {number} y - Center y.
 * @returns {string} SVG markup.
 */
export function berries(x: number, y: number): string {
  return [
    [0, 0],
    [5, -3],
    [4, 4],
    [-4, 3],
  ]
    .map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="3.2" fill="url(#xm-berry)"/>`)
    .join("");
}

/**
 * bauble
 *
 * A hanging bauble on a thin gold string.
 *
 * @param {number} x - Center x.
 * @param {number} top - Where the string starts.
 * @param {number} y - Bauble center y.
 * @param {number} r - Radius.
 * @param {"gold" | "red"} kind - Color.
 * @returns {string} SVG markup.
 */
export function bauble(x: number, top: number, y: number, r: number, kind: "gold" | "red"): string {
  return `<line x1="${x}" y1="${top}" x2="${x}" y2="${y - r}" stroke="#c9a24a" stroke-width="0.8"/><rect x="${f(x - r * 0.32)}" y="${f(y - r - 4)}" width="${f(r * 0.64)}" height="5" rx="1" fill="#b8913c"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#xm-${kind})"/><ellipse cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.4)}" rx="${f(r * 0.28)}" ry="${f(r * 0.18)}" fill="#fff" opacity=".55"/>`;
}

/**
 * sparkles
 *
 * Small gold dots in an area.
 *
 * @param {() => number} R - Seeded random.
 * @param {number} n - How many.
 * @param {number} x0 - Left of the area.
 * @param {number} w - Width of the area.
 * @param {number} h - Height of the area.
 * @returns {string} SVG markup.
 */
export function sparkles(R: () => number, n: number, x0: number, w: number, h: number): string {
  let o = "";
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * w;
    const y = R() * h;
    o += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.8 + R() * 2.2)}" fill="#f3d48a" style="opacity:calc(var(--xm-spark-opacity) + ${(R() * 0.5).toFixed(2)})"/>`;
  }
  return o;
}

/** One classic gold bell. */
function bellOne(rot: number): string {
  return `<g transform="rotate(${rot})"><path d="M-3 -26 Q-15 -24 -16 -8 Q-17 6 -24 12 Q-26 15 -22 16 L22 16 Q26 15 24 12 Q17 6 16 -8 Q15 -24 3 -26Z" fill="url(#xm-bellg)" stroke="#7a5617" stroke-width=".8"/><path d="M-18 6 Q0 10 18 6" stroke="#fff0b8" stroke-width="1.4" fill="none" opacity=".75"/><path d="M-19.5 9.5 Q0 13.5 19.5 9.5" stroke="#8a6420" stroke-width="1" fill="none"/><ellipse cx="0" cy="16" rx="22.5" ry="4" fill="#6e4d12"/><circle cx="0" cy="20" r="4.5" fill="url(#xm-bellg)" stroke="#7a5617" stroke-width=".6"/><path d="M-9 -20 Q-13 -6 -14 4" stroke="#fff4c8" stroke-width="2.2" fill="none" opacity=".55" stroke-linecap="round"/></g>`;
}

/** One holly leaf. */
function hollyLeaf(x: number, y: number, rot: number, c: string): string {
  return `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 0 q5 -4 4 -10 q5 1 6 -4 q4 3 8 0 q-1 5 4 7 q-5 3 -3 9 q-6 -2 -9 3 q-3 -5 -10 -5Z" fill="${c}" stroke="#173d22" stroke-width=".6"/>`;
}

/**
 * bow
 *
 * A red ribbon bow, centered on 0,0.
 *
 * @returns {string} SVG markup.
 */
export function bow(): string {
  return `<g><path d="M0 0 C-20 -18 -38 -6 -30 6 C-24 14 -10 8 0 0Z" fill="url(#xm-ribbon)" stroke="#7d0a1c" stroke-width=".8"/><path d="M0 0 C20 -18 38 -6 30 6 C24 14 10 8 0 0Z" fill="url(#xm-ribbon)" stroke="#7d0a1c" stroke-width=".8"/><path d="M-2 2 L-14 30 L-8 27 L-5 33 L3 4Z" fill="#b3122a"/><path d="M2 2 L14 30 L8 27 L5 33 L-3 4Z" fill="#c8162f"/><ellipse cx="0" cy="1" rx="6" ry="5" fill="#a30d25"/></g>`;
}

/**
 * bells
 *
 * Two classic gold bells with a red bow, holly leaves and berries, centered on x = 0
 * (about 80 wide, from y = -10 to 70).
 *
 * @returns {string} SVG markup.
 */
export function bells(): string {
  return `${hollyLeaf(-30, 14, -30, "#245a31")}${hollyLeaf(14, 4, 20, "#2d6a3a")}${hollyLeaf(-8, 6, -80, "#1f4d2b")}
 <g transform="translate(-14 42) scale(.82)">${bellOne(18)}</g><g transform="translate(14 44) scale(.82)">${bellOne(-16)}</g>
 <circle cx="-6" cy="16" r="3.2" fill="url(#xm-berry)"/><circle cx="1" cy="13" r="3.2" fill="url(#xm-berry)"/><circle cx="6" cy="18" r="3.2" fill="url(#xm-berry)"/>
 <g transform="translate(0 18) scale(.7)">${bow()}</g>`;
}

/**
 * garland
 *
 * A dense pine garland with red berries and small gold and red baubles (64 high).
 *
 * @param {number} W - Width.
 * @returns {string} SVG markup.
 */
export function garland(W: number): string {
  const R = seeded(23);
  let o = "";
  for (let x = -10; x < W + 20; x += 17) {
    o += branch(R, x, 34, -160 + R() * 30, 30 + R() * 10, 0.8);
    o += branch(R, x + 8, 32, -20 + R() * 30, 30 + R() * 10, 0.8);
  }
  const step = W / 358;
  for (const x of [40, 128, 214, 300]) o += berries(Math.round(x * step), 30);
  for (const [x, k] of [
    [86, "gold"],
    [172, "red"],
    [258, "gold"],
  ] as const) {
    const cx = Math.round(x * step);
    o += `<circle cx="${cx}" cy="40" r="7" fill="url(#xm-${k})"/><rect x="${cx - 2.5}" y="31" width="5" height="3" rx="1" fill="#b8913c"/><ellipse cx="${cx - 2.4}" cy="37.6" rx="2" ry="1.3" fill="#fff" opacity=".6"/>`;
  }
  return o;
}

/**
 * flake
 *
 * A six-armed snowflake in a -10…10 box, drawn in the theme's pale flake color.
 *
 * @returns {string} SVG markup.
 */
export function flake(): string {
  return `<g style="stroke:var(--xm-flake)" stroke-width="1.4" stroke-linecap="round" fill="none">${[0, 60, 120, 180, 240, 300]
    .map(
      (a) =>
        `<g transform="rotate(${a})"><line x1="0" y1="0" x2="0" y2="-8.5"/><line x1="0" y1="-5" x2="-2.6" y2="-7.4"/><line x1="0" y1="-5" x2="2.6" y2="-7.4"/></g>`
    )
    .join("")}</g><circle r="1.4" style="fill:var(--xm-flake)"/>`;
}

/**
 * sprig
 *
 * A small holly sprig with three berries, in a 34 × 20 box.
 *
 * @returns {string} SVG markup.
 */
export function sprig(): string {
  return `<path d="M17 12 q-4 -3 -6 -8 q-2 3 -5 2 q1 3 -2 5 q3 1 3 4 q3 -2 5 0 q1 -3 5 -3Z" fill="#245a31" stroke="#173d22" stroke-width=".5"/><path d="M17 12 q4 -3 6 -8 q2 3 5 2 q-1 3 2 5 q-3 1 -3 4 q-3 -2 -5 0 q-1 -3 -5 -3Z" fill="#2d6a3a" stroke="#173d22" stroke-width=".5"/><circle cx="14.6" cy="12.6" r="2.6" fill="url(#xm-rb)"/><circle cx="19.4" cy="12.6" r="2.6" fill="url(#xm-rb)"/><circle cx="17" cy="16.4" r="2.6" fill="url(#xm-rb)"/>`;
}

/**
 * santaHat
 *
 * A small Santa hat in a 46 × 40 box.
 *
 * @returns {string} SVG markup.
 */
export function santaHat(): string {
  return `<path d="M6 30 Q10 10 26 6 Q38 4 42 16 Q36 12 32 16 Q30 24 36 30Z" fill="url(#xm-hatr)"/><circle cx="42" cy="18" r="4.6" fill="#fff" stroke="#e4e4e4" stroke-width=".6"/><rect x="2" y="27" width="38" height="10" rx="5" fill="#fff" stroke="#e4e4e4" stroke-width=".6"/>`;
}

/**
 * pageSceneLeft / pageSceneRight
 *
 * The pine corners of the top scene on every page except Home: the left corner
 * (bow, berries; drawn in a 0…120 box) and the right corner (branches, berries,
 * sparkles; drawn in the 190…390 part of the mockup's 390-wide scene).
 *
 * @returns {string} SVG markup.
 */
export function pageSceneLeft(): string {
  const R = seeded(11);
  let o = "";
  for (const [x, y, a, l] of [
    [-10, -8, 30, 52],
    [-8, 14, 8, 40],
  ])
    o += branch(R, x, y, a, l, 0.75);
  return `${o}${berries(14, 22)}<g transform="translate(18 10) scale(.55)">${bow()}</g>`;
}

/** See pageSceneLeft. */
export function pageSceneRight(): string {
  const R = seeded(29);
  let o = sparkles(R, 18, 190, 200, 70);
  for (const [x, y, a, l] of [
    [400, -8, 150, 96],
    [402, 30, 172, 70],
    [340, -12, 110, 56],
    [404, 64, 190, 40],
    [290, -14, 96, 30],
  ])
    o += branch(R, x, y, a, l, 0.9);
  return `${o}${berries(330, 26)}${berries(372, 58)}`;
}

/**
 * homeSceneLeft / homeSceneRight
 *
 * The Home top scene: bigger pine branches in both corners, berries, a gold swag on
 * the left, and hanging gold and burgundy baubles with sparkles at the right of the title.
 * Left part in a 0…130 box; right part in the 180…390 part of the 390-wide scene.
 *
 * @returns {string} SVG markup.
 */
export function homeSceneLeft(): string {
  const R = seeded(13);
  let o = "";
  for (const [x, y, a, l] of [
    [-10, -6, 40, 90],
    [-6, 30, 15, 70],
    [20, -10, 70, 60],
    [-12, 70, -10, 46],
  ])
    o += branch(R, x, y, a, l, 0.9);
  return `${o}${berries(34, 40)}${berries(12, 78)}<path d="M20 70 q30 20 50 0" stroke="#c9a24a" stroke-width="1.4" fill="none" opacity=".7"/>`;
}

/** See homeSceneLeft. */
export function homeSceneRight(): string {
  const R = seeded(17);
  let o = sparkles(R, 26, 200, 190, 150);
  for (const [x, y, a, l] of [
    [400, -8, 140, 110],
    [402, 40, 165, 80],
    [360, -12, 115, 70],
    [300, -14, 95, 40],
    [404, 90, 190, 50],
    [250, -12, 80, 34],
  ])
    o += branch(R, x, y, a, l, 1);
  return `${o}${berries(352, 62)}${berries(318, 30)}${bauble(300, 0, 96, 13, "gold")}${bauble(338, 0, 128, 11, "red")}${bauble(372, 0, 92, 10, "gold")}${bauble(276, 0, 58, 8, "red")}`;
}

/**
 * panelScene
 *
 * The small scene at the top of a panel or box (Add expense, Add income, Spending
 * limits, Currencies, Login): pine at the right, berries, two baubles and small bells.
 * Drawn in the mockup's 390-wide box; the caller anchors it to the right edge.
 *
 * @returns {string} SVG markup.
 */
export function panelScene(): string {
  const R = seeded(31);
  let o = sparkles(R, 18, 120, 270, 70);
  for (const [x, y, a, l] of [
    [400, -8, 150, 96],
    [402, 30, 172, 70],
    [340, -12, 110, 56],
    [404, 64, 190, 40],
    [290, -14, 96, 30],
  ])
    o += branch(R, x, y, a, l, 0.9);
  return `${o}${berries(372, 58)}${berries(338, 20)}${bauble(300, 0, 22, 5.5, "red")}${bauble(196, 0, 16, 5, "gold")}<g transform="translate(250 1) scale(.6)">${bells()}</g>`;
}

/**
 * snowCap
 *
 * Soft, bumpy snow with a few short, thin icicles along a card's top edge, from the
 * middle to the right corner (the caller mirrors it for the left). The snow and the
 * icicles stop `maxDrop` px below the card's top edge, so they never reach text.
 *
 * @param {number} W - Card width.
 * @param {number} maxDrop - How far (px) the snow may come down into the card.
 * @param {number} seed - Seed for the bumps.
 * @param {string} id - Unique id prefix for the gradients.
 * @param {number} rise - Height scale of the bumps above the edge (1 = normal).
 * @returns {{ svg: string, E: number }} Markup and how far (px) it rises above the card.
 */
export function snowCap(W: number, maxDrop: number, seed: number, id: string, rise = 1): { svg: string; E: number } {
  const E = 14;
  const X0 = Math.round(W * 0.5);
  const r = seeded(seed);
  let x = X0 + 18;
  let top = `M${X0} ${E + 1} Q${X0 + 8} ${E - 3} ${X0 + 18} ${E - 5}`;
  while (x < W - 30) {
    const nx = Math.min(W - 14, x + 20 + r() * 26);
    const h = (8 + r() * 8) * rise;
    top += ` Q${f((x + nx) / 2)} ${f(E - 6 * rise - h)} ${f(nx)} ${f(E - (6 + r() * 2) * rise)}`;
    x = nx;
  }
  const edge = Math.min(E + 14, E + maxDrop);
  top += ` Q${W - 5} ${E - 2} ${W - 7} ${edge}`;
  const dipMax = Math.max(0, (maxDrop - 2) / 1.6);
  let bot = ` Q${W - 9} ${E + Math.min(6, maxDrop)} ${W - 18} ${E + Math.min(4, maxDrop)}`;
  let bx = W - 18;
  const drips: number[] = [];
  while (bx > X0 + 26) {
    const nx = Math.max(X0 + 18, bx - (18 + r() * 30));
    const dip = Math.min(dipMax, r() < 0.45 ? 4 + r() * 6 : 1 + r() * 2);
    bot += ` Q${f((bx + nx) / 2)} ${f(E + 2 + dip * 1.6)} ${f(nx)} ${f(E + 2 + Math.min(r(), dipMax))}`;
    if (dip > 4 && r() < 0.7) drips.push((bx + nx) / 2);
    bx = nx;
  }
  bot += ` Q${X0 + 8} ${E + 3} ${X0} ${E + 1}Z`;
  let ice = "";
  const iceMax = maxDrop - 6;
  const n = iceMax >= 5 ? 2 + Math.floor(r() * 2) : 0;
  for (let k = 0; k < n; k++) {
    const cx = drips.length
      ? drips[Math.floor(r() * drips.length)] + (r() - 0.5) * 8
      : X0 + 30 + r() * (W - X0 - 60);
    const L = Math.min(iceMax, 6 + r() * 9);
    const w = 2.2 + r() * 1.6;
    const y0 = E + 6;
    ice += `<path d="M${f(cx - w)} ${y0} Q${f(cx - w * 0.4)} ${f(y0 + L * 0.6)} ${f(cx)} ${f(y0 + L)} Q${f(cx + w * 0.4)} ${f(y0 + L * 0.6)} ${f(cx + w)} ${y0}Z" fill="url(#${id}i)" stroke="#c4d3e1" stroke-width=".5"/><path d="M${f(cx - w * 0.35)} ${y0 + 1} L${f(cx - 0.2)} ${f(y0 + L * 0.8)}" stroke="#fff" stroke-width=".7" opacity=".9"/>`;
  }
  let spk = "";
  for (let k = 0; k < 10; k++)
    spk += `<circle cx="${f(X0 + 10 + r() * (W - X0 - 20))}" cy="${f(E - 9 * rise + r() * 8 * rise)}" r=".7" fill="#fff"/>`;
  const svg = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--xm-snow-a)"/><stop offset=".55" style="stop-color:var(--xm-snow-b)"/><stop offset="1" style="stop-color:var(--xm-snow-c)"/></linearGradient><linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#cfe3f4" stop-opacity=".55"/></linearGradient></defs>${ice}<path d="${top}${bot}" fill="url(#${id}s)" style="stroke:var(--xm-snow-stroke)" stroke-width=".8"/><path d="${top}" fill="none" stroke="#ffffff" stroke-width="1.4" opacity=".9"/>${spk}`;
  return { svg, E };
}

/**
 * categorySnow
 *
 * The snow scene along the bottom of the Home "By category" card: a soft snow fade,
 * two drifts, snowy fir trees at the right and one small tree at the left, snow dots.
 *
 * @param {number} w - Card width.
 * @param {boolean} dark - Dark mode (dimmer, moonlit snow).
 * @returns {string} SVG markup (118 high).
 */
export function categorySnow(w: number, dark: boolean): string {
  const H = 118;
  const scal = (x1: number, x2: number, y: number, n: number, d: number) => {
    let o = "";
    const st = (x2 - x1) / n;
    for (let i = 0; i < n; i++) {
      const a = x2 - st * i;
      const b = a - st;
      o += ` Q${f((a + b) / 2)} ${f(y + d)} ${f(b)} ${f(y)}`;
    }
    return o;
  };
  const tree = (cx: number, base: number, h: number) => {
    const L = 6;
    let o = `<ellipse cx="${cx}" cy="${base + 1}" rx="${f(h * 0.34)}" ry="3" fill="${dark ? "#0a0607" : "#c9d7e3"}" opacity=".7"/><rect x="${cx - 3}" y="${base - 10}" width="6" height="11" rx="1" fill="#5a3b26"/>`;
    for (let i = 0; i < L; i++) {
      const t = i / L;
      const yb = base - 8 - h * 0.86 * t;
      const yt = yb - h * 0.3;
      const ww = h * 0.72 * (1 - t * 0.82);
      const x1 = cx - ww / 2;
      const x2 = cx + ww / 2;
      o += `<path d="M${cx} ${f(yt)} L${f(x2)} ${f(yb)}${scal(x1, x2, yb, 4, 4)} Z" fill="${["#1b4527", "#1f4d2b", "#245a31", "#285f35", "#2d6a3a", "#336f3f"][i]}"/>`;
      const sy = yt + (yb - yt) * 0.62;
      const sx1 = cx - ww * 0.36;
      const sx2 = cx + ww * 0.36;
      o += `<path d="M${cx} ${f(yt - 1)} L${f(sx2 + 2)} ${f(sy)}${scal(sx1 - 2, sx2 + 2, sy, 3, 5)} Z" fill="${dark ? "#9aa5b1" : "#dbe6ee"}"/>`;
      o += `<path d="M${cx} ${f(yt - 1.5)} L${f(sx2)} ${f(sy - 2)}${scal(sx1, sx2, sy - 2, 3, 4.5)} Z" fill="#ffffff"/>`;
    }
    return o + `<circle cx="${cx}" cy="${f(base - 8 - h * 1.12)}" r="2" fill="#fff"/>`;
  };
  const r = seeded(3);
  let dots = "";
  for (let i = 0; i < 22; i++) {
    const dx = r() * w;
    const dy = 34 + r() * 44;
    dots += `<circle cx="${f(dx)}" cy="${f(dy)}" r="${f(1 + r() * 1.6)}" fill="#fff" stroke="#d3dee8" stroke-width=".6"/>`;
  }
  return `<defs><linearGradient id="xm-snowbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dark ? "#2a2228" : "#eef3f7"}" stop-opacity="0"/><stop offset="1" stop-color="${dark ? "#2c252b" : "#e7eef4"}"/></linearGradient></defs><rect width="${w}" height="${H}" fill="url(#xm-snowbg)"/>${dots}
  <path d="M0 ${H - 30} Q${f(w * 0.2)} ${H - 46} ${f(w * 0.42)} ${H - 30} T${f(w * 0.8)} ${H - 30} T${w} ${H - 42} V${H} H0Z" fill="${dark ? "#4a434b" : "#dfe8ef"}"/>
  ${tree(w - 112, H - 24, 52)}${tree(w - 32, H - 26, 60)}${tree(w - 70, H - 18, 84)}${tree(30, H - 20, 44)}
  <path d="M0 ${H - 18} Q${f(w * 0.22)} ${H - 32} ${f(w * 0.48)} ${H - 18} T${w} ${H - 22} V${H} H0Z" fill="${dark ? "#d6dbe2" : "#ffffff"}"/>
  <path d="M0 ${H - 18} Q${f(w * 0.22)} ${H - 32} ${f(w * 0.48)} ${H - 18} T${w} ${H - 22}" fill="none" stroke="${dark ? "#aab2bd" : "#d3dee8"}" stroke-width="1.2"/>`;
}

/**
 * categoryLights
 *
 * The string of small lights sagging from the middle of the "By category" card's top
 * edge to the right edge, and two gold jingle bells tied with a red bow and holly.
 *
 * @param {number} w - Card width.
 * @param {boolean} dark - Dark mode (lighter wire).
 * @returns {string} SVG markup (96 high).
 */
export function categoryLights(w: number, dark: boolean): string {
  const wireP = (t: number): [number, number] => {
    const x0 = w * 0.46;
    const x1 = w + 4;
    return [x0 + (x1 - x0) * t, 2 + 34 * Math.sin(Math.PI * t * 0.92) + 14 * t];
  };
  let wire = "M";
  for (let i = 0; i <= 40; i++) {
    const [x, y] = wireP(i / 40);
    wire += `${f(x)} ${f(y)} `;
  }
  const cols = ["#ff4d5e", "#ffd166", "#ffe39a"];
  let bulbs = "";
  for (let i = 0; i < 9; i++) {
    const [x, y] = wireP(0.06 + i * 0.105);
    const c = cols[i % 3];
    bulbs += `<g transform="translate(${f(x)} ${f(y)}) rotate(${i % 2 ? 14 : -14})"><circle cx="0" cy="9" r="9" fill="${c}" opacity=".28" class="xm-bulb" style="animation-delay:${(i * 0.37).toFixed(2)}s"/><rect x="-2.2" y="0" width="4.4" height="4" rx="1" fill="#3b3b3b"/><ellipse cx="0" cy="9" rx="3.6" ry="5.4" fill="${c}"/><ellipse cx="-1.2" cy="7.4" rx="1" ry="1.8" fill="#fff" opacity=".7"/></g>`;
  }
  const bell = (x: number, y: number, r: number, rot: number) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})"><circle r="${r}" fill="url(#xm-jgold)" stroke="#8a6420" stroke-width=".6"/><path d="M${-r} ${f(-r * 0.05)} Q0 ${f(r * 0.28)} ${r} ${f(-r * 0.05)}" stroke="#a87c2a" stroke-width="1.2" fill="none"/><path d="M${-r} ${f(-r * 0.12)} Q0 ${f(r * 0.2)} ${r} ${f(-r * 0.12)}" stroke="#fff0b8" stroke-width=".8" fill="none" opacity=".8"/><line x1="${f(-r * 0.42)}" y1="${f(r * 0.55)}" x2="${f(r * 0.42)}" y2="${f(r * 0.55)}" stroke="#4a320b" stroke-width="${f(r * 0.14)}" stroke-linecap="round"/><circle cx="${f(-r * 0.45)}" cy="${f(r * 0.55)}" r="${f(r * 0.16)}" fill="#4a320b"/><circle cx="${f(r * 0.45)}" cy="${f(r * 0.55)}" r="${f(r * 0.16)}" fill="#4a320b"/><ellipse cx="${f(-r * 0.38)}" cy="${f(-r * 0.45)}" rx="${f(r * 0.3)}" ry="${f(r * 0.18)}" fill="#fff" opacity=".65"/><rect x="${f(-r * 0.22)}" y="${-r - 3}" width="${f(r * 0.44)}" height="5" rx="2" fill="#b8913c"/></g>`;
  const leaf = (x: number, y: number, rot: number) =>
    `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 0 q6 -6 4 -12 q5 1 6 -4 q4 3 8 0 q-1 5 4 7 q-5 3 -3 9 q-6 -2 -9 3 q-3 -5 -10 1Z" fill="#245a31" stroke="#173d22" stroke-width=".6"/>`;
  return `<path d="${wire}" stroke="${dark ? "#7a6652" : "#2f3a2f"}" stroke-width="1.3" fill="none"/>${bulbs}
  <line x1="${w - 46}" y1="0" x2="${w - 46}" y2="28" stroke="#8e1b2c" stroke-width="2"/>
  ${leaf(w - 66, 34, -20)}${leaf(w - 30, 30, 200)}
  ${bell(w - 58, 50, 12, -18)}${bell(w - 34, 52, 12, 16)}
  <path d="M${w - 46} 31 l-7 15 l3 -1 l1 3 Z M${w - 46} 31 l7 15 l-3 -1 l-1 3 Z" fill="#a30d25"/><ellipse cx="${w - 54}" cy="27" rx="9" ry="5.5" transform="rotate(-20 ${w - 54} 27)" fill="#c8102e" stroke="#8e0c20" stroke-width=".8"/><ellipse cx="${w - 38}" cy="27" rx="9" ry="5.5" transform="rotate(20 ${w - 38} 27)" fill="#c8102e" stroke="#8e0c20" stroke-width=".8"/><circle cx="${w - 46}" cy="30" r="3.6" fill="#a30d25"/>
  <circle cx="${w - 48}" cy="38" r="2.6" fill="#d4142e"/><circle cx="${w - 43}" cy="39" r="2.6" fill="#b8102a"/>`;
}

/**
 * snowHills
 *
 * Two layers of soft snow hills with nine snow-covered pine trees and a few snow dots,
 * for the very bottom of the Title page.
 *
 * @param {number} W - Width.
 * @param {number} H - Height.
 * @param {boolean} dark - Dark mode (dimmer snow).
 * @returns {string} SVG markup.
 */
export function snowHills(W: number, H: number, dark: boolean): string {
  const sn = dark ? ["#dde4ec", "#9aa8b8", "#8291a3"] : ["#ffffff", "#e3ebf3", "#c6d3df"];
  const gr = dark ? ["#1f4a2c", "#163a22"] : ["#2f6b3f", "#1f4d2b"];
  const r = seeded(7);
  const tree = (x: number, base: number, h: number) => {
    const w = h * 0.62;
    let o = `<rect x="${f(x - h * 0.045)}" y="${f(base - h * 0.12)}" width="${f(h * 0.09)}" height="${f(h * 0.14)}" fill="#5a3b26"/>`;
    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const top = base - h + t * h * 0.2;
      const bot = base - h * 0.1 - (tiers - 1 - t) * h * 0.13;
      const tw = (w * (0.42 + t * 0.2)) / 2;
      let jag = "";
      for (let k = 5; k >= 0; k--) {
        const px = x - tw + k * ((2 * tw) / 5);
        jag += ` L${f(px)} ${f(k % 5 === 0 ? bot : bot + h * 0.035)}`;
        if (k) jag += ` L${f(px - tw / 5)} ${f(bot)}`;
      }
      o += `<path d="M${f(x)} ${f(top)}${jag}Z" fill="${t % 2 ? gr[0] : gr[1]}"/>`;
      o += `<path d="M${f(x)} ${f(top)} L${f(x + tw * 0.55)} ${f(top + (bot - top) * 0.55)} Q${f(x + tw * 0.25)} ${f(top + (bot - top) * 0.62)} ${f(x + tw * 0.05)} ${f(top + (bot - top) * 0.5)} Q${f(x - tw * 0.2)} ${f(top + (bot - top) * 0.66)} ${f(x - tw * 0.6)} ${f(top + (bot - top) * 0.58)}Z" fill="${sn[0]}" opacity=".95"/>`;
    }
    return o;
  };
  const y0 = H - 40;
  const back = `M0 ${H} L0 ${y0 - 6} Q${f(W * 0.22)} ${y0 - 30} ${f(W * 0.45)} ${y0 - 10} Q${f(W * 0.7)} ${y0 + 6} ${W} ${y0 - 22} L${W} ${H}Z`;
  const front = `M0 ${H} L0 ${y0 + 14} Q${f(W * 0.3)} ${y0 - 4} ${f(W * 0.58)} ${y0 + 12} Q${f(W * 0.82)} ${y0 + 24} ${W} ${y0 + 8} L${W} ${H}Z`;
  let backTrees = "";
  let frontTrees = "";
  for (const [x, h] of [
    [22, 46],
    [58, 64],
    [92, 40],
    [W - 120, 42],
    [W - 84, 70],
    [W - 44, 52],
    [W * 0.5 + 30, 34],
  ])
    backTrees += tree(x, y0 - 6 + r() * 6, h);
  for (const [x, h] of [
    [132, 30],
    [W - 160, 28],
  ])
    frontTrees += tree(x, y0 + 10, h);
  let flakes = "";
  for (let i = 0; i < 26; i++)
    flakes += `<circle cx="${f(r() * W)}" cy="${f(r() * (y0 - 10))}" r="${f(0.8 + r() * 1.6)}" fill="${dark ? "#dfe6ee" : "#c9d6e2"}" opacity="${(0.5 + r() * 0.4).toFixed(2)}"/>`;
  return `<defs><linearGradient id="xm-shg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sn[0]}"/><stop offset="1" stop-color="${sn[1]}"/></linearGradient></defs>
  ${flakes}<path d="${back}" fill="url(#xm-shg)" stroke="${sn[2]}" stroke-width=".8" opacity=".9"/>${backTrees}
  <path d="${front}" fill="url(#xm-shg)" stroke="${sn[2]}" stroke-width=".8"/>${frontTrees}`;
}
