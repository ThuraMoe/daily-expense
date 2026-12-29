/**
 * Forest theme artwork: one small leaf (a soft pointed oval with a thin middle vein), in four
 * greens and golds, drawn in a 24 × 24 box. A plain SVG string, made only from numbers and
 * fixed colours (no user text).
 */

/** Leaf colours by mode: leaf fill, then vein. Day leaves are fresher; night ones calmer. */
const COLORS = {
  light: [
    ["#6f9a3e", "#3f5e22"],
    ["#8fb04a", "#55722a"],
    ["#c9a64a", "#86682a"],
    ["#4f8a4a", "#2f5a2e"],
  ],
  dark: [
    ["#5f8f4a", "#2f4f28"],
    ["#7aa35a", "#3f6230"],
    ["#b89a4a", "#6e5a26"],
    ["#3f7a52", "#21452e"],
  ],
} as const;

/**
 * leafSvg
 *
 * One leaf as an SVG that fills its box. Its turn comes from the CSS variable `--fo-r` on
 * the box (set by the caller), so the same markup serves every leaf.
 *
 * @param {number} kind - Which colour (0 to 3).
 * @param {boolean} dark - Night colours.
 * @returns {string} SVG markup.
 */
export function leafSvg(kind: number, dark: boolean): string {
  const [fill, vein] = COLORS[dark ? "dark" : "light"][((kind % 4) + 4) % 4];
  return `<svg viewBox="0 0 24 24" width="100%" height="100%" style="display:block;overflow:visible"><g transform="rotate(-30 12 12)"><path d="M12 1.5C17.2 5.6 17.6 15 12 21C6.4 15 6.8 5.6 12 1.5Z" fill="${fill}" opacity=".92"/><path d="M12 3.2V23" stroke="${vein}" stroke-width=".9" stroke-linecap="round" opacity=".7"/></g></svg>`;
}
