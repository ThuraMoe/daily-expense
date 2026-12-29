import { useId } from "react";

import { useNewYear } from "@/context/AppearanceContext";
import { useTheme } from "@/context/ThemeContext";
import { useIsDesktop } from "@/hooks/useIsDesktop";

/*
 * New Year theme decorations (guide: .ai-rules/design/themes/newyear/IMPLEMENT.md).
 * Owner's choices (2026-12-28): purple and gold; light mode is daytime (balloons, confetti,
 * clouds and the sun, no fireworks); dark mode is the night (stars and fireworks); one sun
 * only (in the sky at the top); no lanterns; the year in the greeting follows the date.
 * Every part renders nothing in other themes. Decorations are static (no animation) and
 * sit only in empty space, behind or beside text, never over it.
 */

/**
 * greetingYear
 *
 * The year the greeting wishes for: in December the coming year, from 1 January on
 * the year that has just started.
 *
 * @param {Date} date - The day (now by default).
 * @returns {number} e.g. 2027 on 28 Dec 2026 and on 2 Jan 2027.
 */
export function greetingYear(date: Date = new Date()): number {
  return date.getMonth() === 11 ? date.getFullYear() + 1 : date.getFullYear();
}

/** A small seeded random number maker, so each decoration always looks the same. */
function seeded(seed: number) {
  let s = (Math.abs(Math.round(seed)) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * fireworkSvg
 *
 * A firework that looks real (port of the guide's `tools/firework.cjs`): tapered streaks
 * that fade in from the centre and droop a little at the tips, small sparks and a soft glow.
 * Drawn around (0, 0) with radius `r`.
 *
 * @param {string} id - Unique prefix for the gradient and filter ids.
 * @param {number} r - Radius.
 * @param {string} col - Main colour.
 * @param {string} tip - Tip colour.
 * @param {number} n - Number of streaks.
 * @param {number} seed - Changes the streaks.
 * @returns {string} SVG markup.
 */
function fireworkSvg(id: string, r: number, col: string, tip: string, n: number, seed: number): string {
  const rn = seeded(seed * 9301 + 49297);
  let defs = `<filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${(r / 14).toFixed(2)}"/></filter><radialGradient id="${id}h"><stop offset="0" stop-color="${col}" stop-opacity=".45"/><stop offset=".5" stop-color="${col}" stop-opacity=".12"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`;
  let rays = "";
  let dots = "";
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rn() * 0.18;
    const L = r * (0.55 + rn() * 0.45);
    const r1 = r * (0.18 + rn() * 0.16);
    const g = r * 0.16 * (L / r) ** 2;
    const ex = Math.cos(a) * L;
    const ey = Math.sin(a) * L + g;
    const mx = Math.cos(a) * L * 0.6;
    const my = Math.sin(a) * L * 0.6 + g * 0.3;
    const gid = `${id}r${k}`;
    defs += `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(Math.sin(a) * r1).toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset=".55" stop-color="${col}" stop-opacity=".75"/><stop offset="1" stop-color="${tip}"/></linearGradient>`;
    rays += `<path d="M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="url(#${gid})" stroke-width="${(r / 34 + (rn() * r) / 60).toFixed(2)}" fill="none" stroke-linecap="round"/>`;
    dots += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${(r / 60 + (rn() * r) / 70).toFixed(2)}" fill="${tip}"/>`;
    for (let t = 0; t < 2; t++) {
      const f = 1.06 + rn() * 0.2;
      dots += `<circle cx="${(Math.cos(a) * L * f).toFixed(1)}" cy="${(Math.sin(a) * L * f + g * f * f + rn() * r * 0.06).toFixed(1)}" r="${(r / 90 + (rn() * r) / 80).toFixed(2)}" fill="${col}" opacity="${(0.4 + rn() * 0.5).toFixed(2)}"/>`;
    }
  }
  return `<defs>${defs}</defs><circle r="${(r * 1.15).toFixed(1)}" fill="url(#${id}h)"/><g filter="url(#${id}b)" opacity=".55">${rays}</g>${rays}${dots}<circle r="${(r / 18).toFixed(1)}" fill="${tip}" opacity=".9"/>`;
}

/** A four-point star (twinkle), centred on (0, 0), about 12 units wide at scale 1. */
const STAR = "M0-6 L1.3-1.3 6 0 1.3 1.3 0 6-1.3 1.3-6 0-1.3-1.3Z";

/**
 * confettiSvg
 *
 * Daytime decoration (light mode, in place of a firework): a few gold stars and small
 * pieces of paper confetti, drawn around (0, 0) with radius `r`.
 *
 * @param {number} r - Radius.
 * @param {number} seed - Changes the pieces.
 * @param {boolean} onButton - Lighter colours for a purple button.
 * @returns {string} SVG markup.
 */
function confettiSvg(r: number, seed: number, onButton: boolean): string {
  const rn = seeded(seed * 7 + 3);
  const cols = onButton ? ["#ffe3a0", "#ffffff", "#ffd36b", "#f6c7d8"] : ["#f2b33d", "#ef6fa8", "#8a5ad6", "#f6a623", "#b89af0"];
  let out = "";
  const count = Math.round(7 + r / 8);
  for (let k = 0; k < count; k++) {
    const px = (rn() * 2 - 1) * r;
    const py = (rn() * 2 - 1) * r * 0.8;
    const col = cols[Math.floor(rn() * cols.length)];
    const w = r / 14 + (rn() * r) / 14;
    if (rn() < 0.6)
      out += `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${w.toFixed(1)}" height="${(w * 0.5).toFixed(1)}" rx="1" fill="${col}" transform="rotate(${Math.round(rn() * 180)} ${px.toFixed(1)} ${py.toFixed(1)})"/>`;
    else out += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(w * 0.32).toFixed(1)}" fill="${col}"/>`;
  }
  if (!onButton) {
    // Two small balloons with strings, so the daytime sparkle reads as a party.
    for (const [bx, by, col, hi] of [
      [-14, -10, "#9b6be0", "#d3b8f7"],
      [8, -20, "#f2b33d", "#ffe7a8"],
    ] as const)
      out += `<path d="M${bx} ${by + 14} q-3 8 2 15 q4 6 -1 12" stroke="#a48fc4" stroke-width="1" fill="none"/><ellipse cx="${bx}" cy="${by}" rx="10" ry="13" fill="${col}"/><path d="M${bx - 2} ${by + 13} l2 3 l2 -3z" fill="${col}"/><ellipse cx="${bx - 3.5}" cy="${by - 4.5}" rx="2.6" ry="4.2" fill="${hi}" opacity=".8" transform="rotate(-20 ${bx - 3.5} ${by - 4.5})"/>`;
  }
  const star = onButton ? "#fff6dc" : "#f2b33d";
  for (const [dx, dy, f] of [
    [0, 0, 1],
    [-0.55, 0.45, 0.5],
    [0.6, -0.4, 0.42],
  ])
    out += `<path transform="translate(${(dx * r).toFixed(1)} ${(dy * r).toFixed(1)}) scale(${((r / 22) * f).toFixed(2)})" d="${STAR}" fill="${star}"/>`;
  return out;
}

/** Firework colours (main, tip) by mode and place, from the guide. */
const FW = {
  gold: { light: ["#f6a623", "#e07b12"], dark: ["#ffbf4a", "#fff4cf"] },
  pink: { light: ["#ef6fa8", "#d94d8f"], dark: ["#ff8cc0", "#ffe3f0"] },
  button: ["#ffd36b", "#fff6dc"],
} as const;

/**
 * NySpark
 *
 * One New Year sparkle: a firework at night (dark mode) or gold stars and confetti in the
 * day (light mode). A square of `size` px; place it with `className` / `style`.
 *
 * @param {number} size - Width and height in px.
 * @param {number} seed - Changes the drawing.
 * @param {"gold" | "pink"} tone - Firework colour (dark mode).
 * @param {boolean} onButton - On a purple button (lighter colours).
 * @param {string} className - Position classes.
 * @param {React.CSSProperties} style - Position styles.
 */
export const NySpark = ({
  size,
  seed = 1,
  tone = "gold",
  onButton = false,
  className = "",
  style,
}: {
  size: number;
  seed?: number;
  tone?: "gold" | "pink";
  onButton?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) => {
  const on = useNewYear();
  const dark = useTheme().theme === "dark";
  const id = `nyf${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!on) return null;
  const r = 40;
  const [col, tip] = onButton ? FW.button : FW[tone][dark ? "dark" : "light"];
  const body = dark ? fireworkSvg(id, r, col, tip, 20, seed) : confettiSvg(r, seed, onButton);
  return (
    <svg
      data-ny-deco
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
      style={style}
      width={size}
      height={size}
      viewBox="-50 -50 100 100"
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
};

/**
 * ridgePath
 *
 * A smooth mountain ridge (sum of a few sine waves) across `width`, filled down to `bottom`.
 *
 * @param {number} width - Width of the drawing.
 * @param {number} base - Lowest line of the ridge.
 * @param {number} amp - Height of the peaks.
 * @param {number} seed - Changes the shape.
 * @param {number} peaks - Number of big peaks.
 * @param {number} bottom - Where the fill ends.
 * @returns {string} An SVG path.
 */
function ridgePath(width: number, base: number, amp: number, seed: number, peaks: number, bottom: number): string {
  const rn = seeded(seed);
  const ph = [rn(), rn(), rn(), rn()].map((v) => v * 6.28);
  const fr = [1, 1.9, 3.7, 7.3].map((k) => ((peaks * Math.PI * 2) / width) * k);
  const am = [1, 0.4, 0.12, 0.03];
  const sum = am.reduce((a, b) => a + b, 0);
  let d = `M0 ${bottom}`;
  for (let x = 0; x <= width + 4; x += 4) {
    const v = am.reduce((acc, a, i) => acc + a * (0.5 + 0.5 * Math.sin(fr[i] * x + ph[i])), 0) / sum;
    d += ` L${x} ${(base - amp * v).toFixed(1)}`;
  }
  return `${d} L${width + 4} ${bottom} Z`;
}

/** Sky and mountain colours of the scene at the top of the page, by mode. */
const SKY = {
  light: { sky: ["#b49cf0", "#e2b2e6", "#ffd3a6"], far: "#dcc0f2", back: "#b892e6", front: "#8d66d4", haze: "rgba(255,240,250,.6)" },
  dark: { sky: ["#120c2e", "#2a1a55", "#4b2a73"], far: "#4a2e78", back: "#3a2463", front: "#2b1a4d", haze: "rgba(201,166,232,.18)" },
};

/** Mountains: three layers with a soft haze between them (drawn 400 × 150, stretched to fit). */
function mountainsSvg(dark: boolean, seed = 3): string {
  const c = SKY[dark ? "dark" : "light"];
  return `<defs><linearGradient id="nyhz${seed}${dark ? "d" : "l"}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.haze}" stop-opacity="0"/><stop offset=".6" stop-color="${c.haze}"/><stop offset="1" stop-color="${c.haze}" stop-opacity="0"/></linearGradient></defs>
<path d="${ridgePath(400, 70, 58, seed, 2, 150)}" fill="${c.far}" opacity="${dark ? 0.85 : 0.85}"/>
<rect y="40" width="404" height="50" fill="url(#nyhz${seed}${dark ? "d" : "l"})"/>
<path d="${ridgePath(400, 100, 52, seed + 8, 2.5, 150)}" fill="${c.back}" opacity="${dark ? 0.95 : 0.85}" ${dark ? "" : 'stroke="#ffe6b8" stroke-width="1.4" stroke-opacity=".8"'}/>
<rect y="72" width="404" height="44" fill="url(#nyhz${seed}${dark ? "d" : "l"})"/>
<path d="${ridgePath(400, 128, 40, seed + 16, 3, 150)}" fill="${c.front}" opacity="${dark ? 1 : 0.85}" ${dark ? "" : 'stroke="#ffd9a0" stroke-width="1.2" stroke-opacity=".7"'}/>`;
}

/** A soft white cloud, about 70 × 30 at scale 1. */
const CLOUD = `<ellipse cx="0" cy="0" rx="34" ry="14" fill="#fff"/><ellipse cx="-14" cy="-8" rx="16" ry="13" fill="#fff"/><ellipse cx="10" cy="-12" rx="18" ry="15" fill="#fff"/>`;

/** One five-petal blossom at (x, y), radius r. */
function blossom(x: number, y: number, r: number, petal: string, heart = "#f2b33d"): string {
  let out = "";
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    out += `<circle cx="${(x + Math.cos(a) * r * 0.62).toFixed(1)}" cy="${(y + Math.sin(a) * r * 0.62).toFixed(1)}" r="${(r * 0.5).toFixed(1)}" fill="${petal}"/>`;
  }
  return `${out}<circle cx="${x}" cy="${y}" r="${(r * 0.3).toFixed(1)}" fill="${heart}"/>`;
}

/** Blossom branch for the top-left corner (behind the avatar): a branch full of pink blossoms and buds. Drawn 100 × 64. */
const BRANCH = `<path d="M-8 10 Q34 26 64 18 Q80 14 98 22" stroke="#6b3f24" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M44 21 Q58 38 52 58" stroke="#6b3f24" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M74 17 Q86 4 96 2" stroke="#6b3f24" stroke-width="1.6" fill="none" stroke-linecap="round"/>${[
  [14, 14, 6, "#f7b6cf"],
  [30, 20, 7, "#fbcfe0"],
  [50, 13, 6.5, "#f7b6cf"],
  [66, 22, 5.5, "#fbcfe0"],
  [86, 12, 6, "#f7b6cf"],
  [56, 40, 6, "#fbcfe0"],
  [50, 56, 4.5, "#f7b6cf"],
  [96, 4, 4, "#fbcfe0"],
]
  .map(([x, y, r, c]) => blossom(x as number, y as number, r as number, c as string))
  .join("")}${[
  [22, 8],
  [40, 26],
  [78, 26],
  [62, 50],
]
  .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#ef8fb4"/>`)
  .join("")}`;

/** Soft gold and pink light spots (bokeh) in the daytime sky, drawn 400 wide. */
function bokehSvg(height: number): string {
  const rn = seeded(19);
  let out = `<defs><radialGradient id="nybk"><stop offset="0" stop-color="#fff3c4" stop-opacity=".95"/><stop offset=".5" stop-color="#ffd27a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient><radialGradient id="nybp"><stop offset="0" stop-color="#ffe3f0" stop-opacity=".9"/><stop offset=".5" stop-color="#f5a6cf" stop-opacity=".35"/><stop offset="1" stop-color="#f5a6cf" stop-opacity="0"/></radialGradient></defs>`;
  for (let i = 0; i < 16; i++) {
    const x = 110 + rn() * 290;
    const y = 8 + rn() * (height * 0.55);
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(4 + rn() * 9).toFixed(1)}" fill="url(#${rn() < 0.65 ? "nybk" : "nybp"})" opacity="${(0.5 + rn() * 0.5).toFixed(2)}"/>`;
  }
  return out;
}

/** Balloons on strings (daytime), about 80 × 110. */
const BALLOONS = [
  [12, 26, "#8a5ad6", "#c9a8f5", 0.95],
  [34, 16, "#f2b33d", "#ffe3a0", 1.1],
  [58, 24, "#ef6fa8", "#ffc3dc", 1],
  [24, 44, "#5fb8e8", "#c8ecff", 0.75],
  [48, 40, "#ffffff", "#ffffff", 0.7],
]
  .map(
    ([x, y, col, hi, s]) =>
      `<path d="M${x} ${(y as number) + 15 * (s as number)} q-3 10 2 18 q4 7 -1 15" stroke="#9a86b8" stroke-width=".8" fill="none"/><ellipse cx="${x}" cy="${y}" rx="${10 * (s as number)}" ry="${12.5 * (s as number)}" fill="${col}"/><path d="M${(x as number) - 2} ${(y as number) + 12.5 * (s as number)} l2 3 l2 -3z" fill="${col}"/><ellipse cx="${(x as number) - 3.5 * (s as number)}" cy="${(y as number) - 4.5 * (s as number)}" rx="${2.5 * (s as number)}" ry="${4 * (s as number)}" fill="${hi}" opacity=".7" transform="rotate(-20 ${(x as number) - 3.5 * (s as number)} ${(y as number) - 4.5 * (s as number)})"/>`
  )
  .join("");

/**
 * NewYearScene
 *
 * The sky at the top of every page: a gradient that fades into the page colour, the sun
 * glow on the right, three layers of mountains, a blossom branch in the top-left corner
 * (behind the avatar) and, on Home, balloons (day) or fireworks (night) in the free space
 * between the date button and the round buttons. Dark mode adds small stars. Only the sky
 * and the mountains stretch to the width; the branch, balloons and fireworks keep their size.
 * Put it first in `<main>` (or a page's own frame); it sits behind the page.
 *
 * @param {"home" | "page" | "login"} variant - Home gets the taller scene with balloons / fireworks.
 * @param {string} routeKey - The page path (a new page draws a fresh scene).
 */
export const NewYearScene = ({ variant, routeKey }: { variant: "home" | "page" | "login"; routeKey?: string }) => {
  const on = useNewYear();
  const dark = useTheme().theme === "dark";
  const isDesktop = useIsDesktop();
  const id = `nys${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!on) return null;
  const home = variant === "home";
  const height = home ? (isDesktop ? 300 : 330) : 210;
  const c = SKY[dark ? "dark" : "light"];
  const page = dark ? "#151029" : "#f6ebf6";
  let stars = "";
  if (dark) {
    const rn = seeded(7);
    for (let i = 0; i < 46; i++)
      stars += `<circle cx="${(rn() * 400).toFixed(1)}" cy="${(rn() * 150).toFixed(1)}" r="${(0.5 + rn() * 1.1).toFixed(1)}" fill="#fff" opacity="${(0.3 + rn() * 0.6).toFixed(2)}"/>`;
  }
  const twinkles = [
    [0.52, 18, 0.6],
    [0.94, 26, 0.5],
    [0.4, 86, 0.45],
  ];
  return (
    <div
      key={routeKey}
      data-ny-behind
      data-deco
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden md:rounded-t-[40px]"
      style={{ height, background: `linear-gradient(to bottom, ${c.sky[0]} 0%, ${c.sky[1]} 40%, ${c.sky[2]} 68%, ${page} 100%)` }}
    >
      {dark && (
        <svg className="absolute inset-x-0 top-0 h-[150px] w-full" viewBox="0 0 400 150" preserveAspectRatio="none" dangerouslySetInnerHTML={{ __html: stars }} />
      )}
      {/* The one sun, daytime only: a warm glow and the sun itself on the right (no moon or glow at night). */}
      {!dark && (
      <div
        className="absolute"
        style={{
          right: isDesktop ? "6%" : -30,
          top: home ? 30 : 0,
          width: dark ? 180 : 230,
          height: dark ? 180 : 230,
          borderRadius: "50%",
          background: dark
            ? "radial-gradient(circle, rgba(255,207,122,.5) 0%, rgba(255,194,118,.28) 35%, rgba(255,194,118,0) 70%)"
            : "radial-gradient(circle, #fffbe8 0%, #fff3c8 13%, rgba(255,222,150,.9) 21%, rgba(255,190,110,.5) 42%, rgba(255,170,110,0) 70%)",
        }}
      />
      )}
      {!dark && (
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 400 ${height}`} preserveAspectRatio="xMidYMin slice">
          <g dangerouslySetInnerHTML={{ __html: bokehSvg(height) }} />
          <g opacity=".85" dangerouslySetInnerHTML={{ __html: `<g transform="translate(250 34) scale(.9)">${CLOUD}</g><g transform="translate(372 18) scale(.7)">${CLOUD}</g><g transform="translate(150 12) scale(.55)" opacity=".7">${CLOUD}</g>` }} />
        </svg>
      )}
      {/* Mountains on the right, fading in from the left; stretched to the width on PC. */}
      <svg
        className="absolute right-0"
        style={{
          top: home ? (isDesktop ? 96 : 120) : 56,
          width: isDesktop ? "72%" : "62%",
          minWidth: 230,
          height: home ? (dark ? 150 : 170) : 110,
          WebkitMaskImage: "linear-gradient(to right, transparent, #000 35%)",
          maskImage: "linear-gradient(to right, transparent, #000 35%)",
        }}
        viewBox="0 0 400 150"
        preserveAspectRatio="none"
        dangerouslySetInnerHTML={{ __html: mountainsSvg(dark) }}
      />
      <div className="absolute inset-x-0 bottom-0" style={{ height: "48%", background: `linear-gradient(to bottom, ${page}00, ${page})` }} />
      {/* Blossom branch in the top-left corner (no lanterns: owner's choice). */}
      {variant !== "login" && (
        <svg className="absolute left-0 top-0" width={dark ? 120 : 140} height={dark ? 77 : 90} viewBox="0 0 100 64" dangerouslySetInnerHTML={{ __html: BRANCH }} />
      )}
      {/* Small gold stars. */}
      <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 400 ${height}`} preserveAspectRatio="xMidYMin slice">
        {twinkles.map(([x, y, s], i) => (
          <path key={i} transform={`translate(${x * 400} ${y}) scale(${s})`} d={STAR} fill="#f2b33d" opacity={0.75} />
        ))}
      </svg>
      {/* Night, top right: more fireworks, in the free sky right of the title and above the round
          buttons (behind them, never over them). */}
      {dark &&
        (isDesktop
          ? [
              { right: 455, top: 20, size: 52, seed: 23, tone: "pink" as const, cls: "hidden lg:block" },
              { right: 24, top: -16, size: 52, seed: 29, tone: "gold" as const, cls: "" },
              { right: 210, top: -12, size: 40, seed: 31, tone: "gold" as const, cls: "" },
            ]
          : home
            ? [
                { right: -8, top: 60, size: 72, seed: 23, tone: "pink" as const, cls: "" },
                { right: 36, top: -12, size: 44, seed: 29, tone: "gold" as const, cls: "" },
                { right: 58, top: 112, size: 34, seed: 31, tone: "gold" as const, cls: "" },
              ]
            : [{ right: 4, top: 62, size: 46, seed: 23, tone: "pink" as const, cls: "" }]
        ).map((f, i) => (
          <svg
            key={i}
            className={`absolute ${f.cls}`}
            style={{ right: f.right, top: f.top, width: f.size, height: f.size }}
            viewBox="-50 -50 100 100"
            dangerouslySetInnerHTML={{
              __html: fireworkSvg(`${id}n${i}`, 40, FW[f.tone].dark[0], FW[f.tone].dark[1], 20, f.seed),
            }}
          />
        ))}
      {/* Home: balloons (day) or a firework (night) in the gap between the date button and the
          round buttons, above them (PC: only when the top bar is one row, from lg). */}
      {home &&
        (dark ? (
          <svg
            className={`absolute ${isDesktop ? "hidden lg:block" : ""}`}
            style={isDesktop ? { right: 360, top: 4, width: 92, height: 92 } : { right: 100, top: -8, width: 64, height: 64 }}
            viewBox="-50 -50 100 100"
            dangerouslySetInnerHTML={{ __html: fireworkSvg(`${id}a`, 40, FW.gold.dark[0], FW.gold.dark[1], 22, 11) }}
          />
        ) : (
          <svg
            className={`absolute ${isDesktop ? "hidden lg:block" : ""}`}
            style={isDesktop ? { right: 370, top: 6, width: 70, height: 96 } : { right: 106, top: -4, width: 52, height: 72 }}
            viewBox="0 0 80 110"
            dangerouslySetInnerHTML={{ __html: BALLOONS }}
          />
        ))}
    </div>
  );
};

/**
 * NyGreeting
 *
 * "Happy New Year <year>" in gold handwriting. On the phone money card it is three lines,
 * tilted, between the top row and the amount (the card is taller in this theme to make
 * room). On PC it is one line in the sky, right of the "December spending" title, and it
 * shrinks with the space so it never overlaps.
 *
 * @param {"card" | "sky"} where - Inside the phone money card, or beside the PC title.
 */
export const NyGreeting = ({ where }: { where: "card" | "sky" }) => {
  const on = useNewYear();
  const dark = useTheme().theme === "dark";
  if (!on) return null;
  const year = greetingYear();
  if (where === "card")
    return (
      <div
        data-ny-deco
        aria-hidden="true"
        className="ny-script ny-gold pointer-events-none absolute left-[100px] top-[34px] z-[2] -rotate-[7deg] text-center leading-[0.9]"
      >
        <div className="text-[24px]">Happy</div>
        <div className="ml-2 text-[33px]">New Year</div>
        <div className="ml-[30px] text-[29px]">{year}</div>
      </div>
    );
  return (
    <span
      aria-label={`Happy New Year ${year}`}
      className={`ny-script pointer-events-none hidden min-w-0 -rotate-[4deg] overflow-hidden whitespace-nowrap py-2 leading-none md:inline-block ${
        dark ? "ny-gold" : "ny-gold-day"
      }`}
      style={{ fontSize: "clamp(22px, 2.4vw, 34px)" }}
    >
      Happy New Year {year}
    </span>
  );
};

/** The gift icon (Fluent Emoji Flat "wrapped gift", MIT licence; from the guide's tools/icons.json). */
const GIFT = `<g fill="none"><path fill="#fcd53f" d="M24.888 30H7.112A2.093 2.093 0 0 1 5 27.914V15l10.877-3.06L27 15v12.914C27 29.06 26.06 30 24.888 30"/><path fill="#f8312f" d="M27 5.847c0-3.384-4.045-5.106-6.466-2.763L16 7.479l-4.533-4.395C9.045.73 5 2.463 5 5.847C5 7.04 5.957 8 7.142 8L16 10.17L24.858 8A2.157 2.157 0 0 0 27 5.847"/><path fill="#ffb02e" d="M27.662 8H4.337C3.6 8 3 8.6 3 9.342v4.316C3 14.4 3.6 15 4.338 15h23.324C28.4 15 29 14.4 29 13.658V9.342C29 8.6 28.4 8 27.662 8"/><path fill="#ca0b4a" d="M16.005 3C14.345 3 13 4.37 13 6.06V30h6V6.06C19.01 4.37 17.666 3 16.005 3"/></g>`;

/** A small fir tree (Fluent Emoji Flat "evergreen tree", MIT licence), drawn 32 × 32. */
const FIR = `<g fill="none"><path fill="#6d4534" d="M19.157 30h-6.311c-.536 0-.943-.608-.826-1.243L12.535 26h6.933l.514 2.757c.108.635-.289 1.243-.825 1.243"/><path fill="#44911b" d="m14.877 6.714l-2.699 5.127c-.504.952.12 2.159 1.128 2.159h.602C11.747 14 10 15.592 10 17.561c0 .8.71 1.439 1.579 1.439h.144C9.116 19 7 21.227 7 23.971C7 25.649 8.294 27 9.878 27h12.244C23.716 27 25 25.639 25 23.971C25.01 21.227 22.894 19 20.277 19h.144C21.3 19 22 18.352 22 17.561C22 15.601 20.253 14 18.092 14h.602c1.007 0 1.632-1.196 1.128-2.16l-2.7-5.126c-.493-.952-1.741-.952-2.245 0"/></g>`;

/**
 * NyGift
 *
 * The gift with two small firs on the money card's bottom-right corner, standing out past
 * the edge. It may touch the corner of the "Left" box, but never its amount.
 */
export const NyGift = () => {
  const on = useNewYear();
  if (!on) return null;
  return (
    <span data-ny-deco aria-hidden="true" className="pointer-events-none absolute -bottom-[14px] -right-[12px] z-[3] h-[58px] w-[58px] [filter:drop-shadow(0_4px_6px_rgba(40,10,80,.35))]">
      <svg className="absolute -bottom-0.5 -left-[22px]" width={34} height={24} viewBox="0 0 48 32" dangerouslySetInnerHTML={{ __html: `<g transform="translate(0 2) scale(.85)">${FIR}</g><g transform="translate(20 8) scale(.7)">${FIR}</g>` }} />
      <svg className="absolute inset-0" width={58} height={58} viewBox="0 0 32 32" dangerouslySetInnerHTML={{ __html: GIFT }} />
    </span>
  );
};

/**
 * NyHills
 *
 * A soft strip of hills with three small firs along the bottom of a card (56px tall,
 * behind the content). Put it inside a card that has `data-ny-host`.
 *
 * @param {boolean} firs - Draw the small firs on the right.
 */
export const NyHills = ({ firs = true }: { firs?: boolean }) => {
  const on = useNewYear();
  const dark = useTheme().theme === "dark";
  if (!on) return null;
  const a = dark ? "#2e2252" : "#efe3f3";
  const b = dark ? "#261b46" : "#e6d6ee";
  return (
    <div data-ny-deco aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]">
      <svg className="absolute inset-x-0 bottom-0 h-[56px] w-full" viewBox="0 0 350 56" preserveAspectRatio="none">
        <path d="M0 44 Q90 26 180 40 T350 30 V56 H0Z" fill={a} />
        <path d="M0 50 Q120 38 230 48 T350 44 V56 H0Z" fill={b} />
      </svg>
      {firs && (
        <svg className="absolute bottom-2 right-4" width={66} height={34} viewBox="0 0 66 34" dangerouslySetInnerHTML={{ __html: `<g transform="translate(0 8) scale(.75)">${FIR}</g><g transform="translate(20 0) scale(1)">${FIR}</g><g transform="translate(46 10) scale(.65)">${FIR}</g>` }} />
      )}
    </div>
  );
};

/**
 * NyChartArt
 *
 * Soft mountains behind the Daily spending chart, at the bottom right, at 60% opacity (no
 * sun: the owner keeps one sun, in the sky). Put it inside a card that has `data-ny-host`.
 */
export const NyChartArt = () => {
  const on = useNewYear();
  const dark = useTheme().theme === "dark";
  if (!on) return null;
  return (
    <div data-ny-deco aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit] opacity-60">
      <svg
        className="absolute bottom-0 right-0 h-[120px] w-[70%]"
        style={{ WebkitMaskImage: "linear-gradient(to right, transparent, #000 40%)", maskImage: "linear-gradient(to right, transparent, #000 40%)" }}
        viewBox="0 0 400 150"
        preserveAspectRatio="none"
        dangerouslySetInnerHTML={{ __html: mountainsSvg(dark, 31) }}
      />
    </div>
  );
};
