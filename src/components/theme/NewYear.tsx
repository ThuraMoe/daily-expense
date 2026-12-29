import { useId } from "react";

import artPcDark1x from "@/theme/newyear/art-pc-dark-1x.webp";
import artPcDark2x from "@/theme/newyear/art-pc-dark-2x.webp";
import artPcDarkJpg from "@/theme/newyear/art-pc-dark.jpg";
import artPcLight1x from "@/theme/newyear/art-pc-light-1x.webp";
import artPcLight2x from "@/theme/newyear/art-pc-light-2x.webp";
import artPcLightJpg from "@/theme/newyear/art-pc-light.jpg";
import artPhoneDarkJpg from "@/theme/newyear/art-phone-dark.jpg";
import artPhoneDarkWebp from "@/theme/newyear/art-phone-dark.webp";
import artPhoneLightJpg from "@/theme/newyear/art-phone-light.jpg";
import artPhoneLightWebp from "@/theme/newyear/art-phone-light.webp";
import petalsPcDark from "@/theme/newyear/petals-pc-dark.webp";
import petalsPcLight from "@/theme/newyear/petals-pc-light.webp";
import petalsPhoneDark from "@/theme/newyear/petals-phone-dark.webp";
import petalsPhoneLight from "@/theme/newyear/petals-phone-light.webp";

import { useNewYear } from "@/context/AppearanceContext";
import { useTheme } from "@/context/ThemeContext";
import { useIsDesktop } from "@/hooks/useIsDesktop";

/*
 * New Year theme decorations (guide: .ai-rules/design/themes/newyear/IMPLEMENT.md).
 * Owner's choices: purple and gold; no lanterns; the year in the greeting follows the date.
 * From 2026-12-29 the sky at the top is the owner's own painted background (NewYearScene) with
 * the greeting as real text over it (NyHero).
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

/** The owner's painted New Year backgrounds (blossom branch, dawn sky, mountains, fireworks,
 *  fallen petals), given for this app on 2026-12-29 in large sizes (PC 2986 x 1280, phone
 *  2688 x 1512). Never upscaled: PC gets the full 2986 px on 2x screens and a 1493 px copy on 1x
 *  screens; phones get a 1344 px copy (over 3 image px per CSS px). webp, with a jpg for old
 *  browsers. `y` is the part of the painting kept in the band (object-position). */
const ART = {
  phone: {
    light: { webp: artPhoneLightWebp, jpg: artPhoneLightJpg, y: "0%" },
    dark: { webp: artPhoneDarkWebp, jpg: artPhoneDarkJpg, y: "0%" },
  },
  pc: {
    light: { webp: `${artPcLight1x} 1x, ${artPcLight2x} 2x`, jpg: artPcLightJpg, y: "55%" },
    dark: { webp: `${artPcDark1x} 1x, ${artPcDark2x} 2x`, jpg: artPcDarkJpg, y: "20%" },
  },
};

/** The fallen petals, cut out of the owner's paintings as one transparent strip each (from
 *  height `y0` of the painting down), with each petal's box in the painting's own pixels
 *  [x, y from y0, width, height]. Each petal is shown on its own (a window into the strip), so
 *  it can drift gently. PC strips keep the painting's full 2986 px, phone strips 1344 px. */
const PETALS = {
  pc: {
    light: { src: petalsPcLight, w: 2986, h: 1280, y0: 1004, boxes: [[85, 75, 46, 23], [140, 124, 74, 44], [208, 182, 52, 40], [234, 20, 144, 130], [353, 134, 53, 49], [425, 48, 45, 30], [481, 116, 121, 116], [622, 53, 87, 73], [708, 139, 51, 31], [747, 184, 74, 48], [894, 124, 82, 69], [1010, 115, 46, 27], [1114, 170, 48, 29], [1542, 0, 46, 13], [1907, 130, 75, 67], [2074, 128, 46, 31], [2136, 183, 67, 38], [2219, 114, 67, 59], [2307, 74, 77, 82], [2420, 117, 120, 115], [2525, 67, 55, 35], [2620, 27, 132, 121], [2747, 166, 81, 49], [2825, 66, 65, 44]] as [number, number, number, number][] },
    dark: { src: petalsPcDark, w: 2986, h: 1280, y0: 947, boxes: [[96, 102, 36, 26], [112, 202, 59, 35], [196, 63, 117, 108], [334, 134, 113, 113], [462, 100, 51, 39], [521, 147, 127, 117], [752, 144, 70, 44], [974, 218, 58, 37], [1106, 200, 41, 22], [1897, 229, 53, 31], [2073, 148, 52, 29], [2217, 182, 90, 80], [2368, 115, 94, 82], [2388, 218, 55, 35], [2538, 123, 116, 111], [2668, 75, 78, 64], [2684, 196, 69, 49], [2797, 39, 39, 29], [2812, 134, 64, 36]] as [number, number, number, number][] },
  },
  phone: {
    light: { src: petalsPhoneLight, w: 2688, h: 1512, y0: 1262, boxes: [[104, 52, 53, 32], [190, 45, 126, 126], [351, 10, 90, 85], [394, 144, 69, 47], [483, 65, 55, 33], [570, 75, 112, 105], [773, 146, 67, 37], [930, 86, 81, 84], [1600, 122, 54, 30], [1818, 159, 69, 39], [1886, 47, 80, 83], [2060, 62, 122, 124], [2263, 8, 99, 90], [2305, 152, 57, 36], [2418, 67, 115, 113], [2533, 31, 51, 31]] as [number, number, number, number][] },
    dark: { src: petalsPhoneDark, w: 2688, h: 1512, y0: 1209, boxes: [[119, 108, 57, 37], [219, 61, 37, 24], [224, 119, 118, 111], [336, 55, 109, 112], [488, 181, 62, 38], [558, 103, 85, 46], [637, 165, 70, 66], [740, 102, 45, 27], [855, 168, 50, 29], [1917, 165, 57, 36], [2058, 85, 48, 30], [2077, 193, 59, 34], [2158, 121, 92, 92], [2296, 63, 106, 102], [2386, 148, 73, 71], [2510, 79, 53, 35]] as [number, number, number, number][] },
  },
};

/**
 * NyPetals
 *
 * The fallen petals at the foot of the Home sky, as a crisp layer of their own (the painting
 * fades out there). Each petal drifts slowly in place (a small sway and turn, each at its own
 * pace); still when Animations are off or the phone asks for reduced motion. Behind the page
 * content and never in the way of a tap.
 *
 * @param {boolean} pc - PC (the strip sits at the bottom of the 340px band) or phone (the
 *   petals sit exactly where they are painted).
 * @param {boolean} dark - Night painting.
 */
const NyPetals = ({ pc, dark }: { pc: boolean; dark: boolean }) => {
  const p = PETALS[pc ? "pc" : "phone"][dark ? "dark" : "light"];
  const stripH = p.h - p.y0;
  return (
    <div
      data-ny-petals
      data-deco
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden"
      style={pc ? { height: 340 } : { aspectRatio: `${p.w} / ${p.h}` }}
    >
      <div
        className="absolute inset-x-0"
        style={{ aspectRatio: `${p.w} / ${stripH}`, ...(pc ? { bottom: 0 } : { top: `${(p.y0 / p.h) * 100}%` }) }}
      >
        {p.boxes.map(([x, y, w, h], i) => (
          <span
            key={i}
            className="ny-petal absolute bg-no-repeat"
            style={{
              left: `${(x / p.w) * 100}%`,
              top: `${(y / stripH) * 100}%`,
              width: `${(w / p.w) * 100}%`,
              aspectRatio: `${w} / ${h}`,
              backgroundImage: `url(${p.src})`,
              backgroundSize: `${(p.w / w) * 100}% auto`,
              backgroundPosition: `${(x / (p.w - w)) * 100}% ${(y / Math.max(1, stripH - h)) * 100}%`,
              animationDuration: `${6 + ((i * 7) % 5)}s`,
              animationDelay: `-${(i * 1.3) % 6}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * NewYearScene
 *
 * The painted New Year sky at the top of every page: the owner's background art, pinned to the
 * left (so the blossom branch always shows), covering the width and fading softly into the page
 * at the bottom (the fallen petals fade out there). It scrolls away with the page. Phone Home
 * shows the whole painting (16:9); PC Home a 340px band; other pages and the login card a
 * shorter one. The greeting sits on it (NyHero). Put it first in `<main>` (or
 * a page's own frame); it sits behind the page.
 *
 * @param {"home" | "page" | "login"} variant - Home gets the taller band.
 * @param {string} routeKey - The page path (a new page starts a fresh band).
 */
export const NewYearScene = ({ variant, routeKey }: { variant: "home" | "page" | "login"; routeKey?: string }) => {
  const on = useNewYear();
  const dark = useTheme().theme === "dark";
  const isDesktop = useIsDesktop();
  if (!on) return null;
  const wide = isDesktop && variant !== "login";
  const art = ART[wide ? "pc" : "phone"][dark ? "dark" : "light"];
  // Phone Home shows the whole painting across the width (16:9); the rest use a fixed height.
  const size =
    variant === "home"
      ? isDesktop
        ? { height: 340 }
        : { aspectRatio: "2688 / 1512" }
      : { height: variant === "login" ? 300 : isDesktop ? 230 : 170 };
  // Soft fade into the page; it ends before the fallen petals at the very bottom reach the cards.
  const fade = "linear-gradient(to bottom, #000 0%, #000 52%, transparent 90%)";
  return (
    <>
      <div
        key={routeKey}
        data-ny-behind
        data-deco
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden md:rounded-t-[40px]"
        style={{ ...size, WebkitMaskImage: fade, maskImage: fade }}
      >
        <picture>
          <source type="image/webp" srcSet={art.webp} />
          <img
            src={art.jpg}
            alt=""
            decoding="async"
            draggable={false}
            className="h-full w-full object-cover"
            style={{ objectPosition: `0% ${art.y}` }}
          />
        </picture>
      </div>
      {/* Home: the fallen petals at the foot of the sky, crisp and drifting gently. */}
      {variant === "home" && <NyPetals key={`p${routeKey}`} pc={isDesktop} dark={dark} />}
    </>
  );
};

/**
 * NyHero
 *
 * Home's New Year greeting on the painted sky: "Happy New Year" in gold handwriting above the
 * year in big gold letters with a soft glow and a small gold swoosh (real text, so it stays
 * sharp at any size). The year follows the date (greetingYear: the coming year in December,
 * the new year from 1 January), so it changes by itself every year. Kept short so the money
 * card shows right away; it scrolls away with the page.
 */
export const NyHero = () => {
  const on = useNewYear();
  const dark = useTheme().theme === "dark";
  if (!on) return null;
  const year = greetingYear();
  return (
    <div
      data-ny-hero
      role="img"
      aria-label={`Happy New Year ${year}`}
      className="pointer-events-none relative z-[1] -my-1 flex select-none flex-col items-center pl-[16%] leading-none md:-my-2 md:pl-[22%]"
    >
      <span aria-hidden="true" className={`ny-script ${dark ? "ny-gold" : "ny-gold-day"} -mb-1 -rotate-[4deg] text-[30px] md:-mb-2 md:text-[42px]`}>
        Happy New Year
      </span>
      <span aria-hidden="true" className="relative">
        <span className={`ny-year ${dark ? "ny-year-night" : "ny-year-day"} text-[62px] md:text-[88px]`}>{year}</span>
        <svg
          aria-hidden="true"
          className="absolute -bottom-1 -right-6 h-[18px] w-[96px] md:-right-9 md:h-[26px] md:w-[140px]"
          viewBox="0 0 140 26"
          fill="none"
        >
          <path d="M2 20 C40 24 92 20 136 4" stroke={dark ? "#ffd27a" : "#e39a2e"} strokeWidth="3" strokeLinecap="round" opacity=".85" />
        </svg>
      </span>
    </div>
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
