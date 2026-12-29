import { useEffect, useId, useRef, useState } from "react";

import batImg from "@/theme/forest/animals/bat.webp";
import birdImg from "@/theme/forest/animals/bird.webp";
import butterflyImg from "@/theme/forest/animals/butterfly.webp";
import fawnImg from "@/theme/forest/animals/fawn.webp";
import foxImg from "@/theme/forest/animals/fox.webp";
import frogImg from "@/theme/forest/animals/frog.webp";
import fireflyAImg from "@/theme/forest/animals/firefly-a.webp";
import fireflyBImg from "@/theme/forest/animals/firefly-b.webp";
import hedgehogImg from "@/theme/forest/animals/hedgehog.webp";
import lunaMothImg from "@/theme/forest/animals/luna-moth.webp";
import owlImg from "@/theme/forest/animals/owl.webp";
import rabbitImg from "@/theme/forest/animals/rabbit.webp";
import raccoonImg from "@/theme/forest/animals/raccoon.webp";
import squirrelImg from "@/theme/forest/animals/squirrel.webp";

import bannerPcDarkJpg from "@/theme/forest/banner-pc-dark.jpg";
import bannerPcDarkWebp from "@/theme/forest/banner-pc-dark.webp";
import bannerPcLightJpg from "@/theme/forest/banner-pc-light.jpg";
import bannerPcLightWebp from "@/theme/forest/banner-pc-light.webp";
import bannerPhoneDarkJpg from "@/theme/forest/banner-phone-dark.jpg";
import bannerPhoneDarkWebp from "@/theme/forest/banner-phone-dark.webp";
import bannerPhoneLightJpg from "@/theme/forest/banner-phone-light.jpg";
import bannerPhoneLightWebp from "@/theme/forest/banner-phone-light.webp";

import { useForest } from "@/context/AppearanceContext";
import { useTheme } from "@/context/ThemeContext";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { leafSvg } from "@/theme/forest/leaf";
import vinePurpleImg from "@/theme/forest/vine-purple.webp";
import vineImg from "@/theme/forest/vine.webp";
import { useRemeasure } from "./Christmas";
import { contentBoxes, hits, type Box } from "./measure";

/*
 * Forest decorations (redone 2026-12-29 after the New Year theme, owner's preview v3):
 * the owner's painted forest as a short banner at the top of each page that fades into the
 * page (ForestScene), a few leaves falling slowly over it, and a leaf or two resting on card
 * corners (FirSprays). Every part renders nothing in other themes, never takes taps and is
 * hidden from screen readers. Leaves on cards measure the card, so they never cover text,
 * numbers, icons, buttons or fields. Still when Animations are off or reduced motion is asked.
 */

/** A card corner: top-left, top-right, bottom-left, bottom-right. */
export type Corner = "tl" | "tr" | "bl" | "br";

/** One leaf spot: which corner, a size hint (px, bigger means a bigger card) and an old flag (unused). */
export type SprayPlan = [corner: Corner, size: number, cone?: boolean];

/** A small seeded random number maker, so each leaf always looks the same. */
function seeded(seed: number) {
  let s = (Math.abs(Math.round(seed)) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * seedOf
 *
 * Turns a React id into a number, so each card gets its own (stable) leaves.
 *
 * @param {string} id - A React id.
 * @returns {number} A whole number.
 */
function seedOf(id: string): number {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 100000;
  return h;
}

/**
 * autoPlan
 *
 * Leaf spots for a card of a given size: big cards get two (top-right and bottom-left),
 * other cards one (top-right), very small cards none.
 *
 * @param {number} w - Card width (px).
 * @param {number} h - Card height (px).
 * @returns {SprayPlan[]} The spots to try.
 */
function autoPlan(w: number, h: number): SprayPlan[] {
  if (h < 60 || w < 110) return [];
  if (w > 280 && h > 200) return [["tr", 120], ["bl", 90]];
  return [["tr", 64]];
}

/**
 * filledBoxes
 *
 * Boxes of elements inside a card that are painted with a gradient or picture (such as the
 * coloured part of a bar), which a background-colour check alone would miss.
 *
 * @param {HTMLElement} card - The card.
 * @returns {Box[]} Boxes relative to the card's top-left corner.
 */
function filledBoxes(card: HTMLElement): Box[] {
  const cr = card.getBoundingClientRect();
  const out: Box[] = [];
  for (const el of Array.from(card.querySelectorAll<HTMLElement>("*"))) {
    if (el.closest("[data-deco]") || el.closest("svg")) continue;
    if (getComputedStyle(el).backgroundImage === "none") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    out.push({ left: r.left - cr.left, top: r.top - cr.top, right: r.right - cr.left, bottom: r.bottom - cr.top });
  }
  return out;
}

/**
 * animalBoxes
 *
 * Boxes of the Forest animals shown in a card, so leaves keep clear of them.
 *
 * @param {HTMLElement} card - The card.
 * @returns {Box[]} Boxes relative to the card's top-left corner.
 */
function animalBoxes(card: HTMLElement): Box[] {
  const cr = card.getBoundingClientRect();
  return Array.from(card.querySelectorAll<HTMLElement>("[data-fo-animal]"))
    .filter((el) => el.style.visibility !== "hidden")
    .map((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left - cr.left, top: r.top - cr.top, right: r.right - cr.left, bottom: r.bottom - cr.top };
    });
}

/** The owner's two painted corner vines (green with white flowers, and with purple flowers):
 *  height / width, and where they have leaves as parts of their box (left, top, right,
 *  bottom, 0 to 1): the branch along the top, then the vine hanging down the right side. */
const VINES = {
  green: { src: vineImg, ratio: 259 / 240, shape: [[0, 0, 1, 0.34], [0.5, 0.34, 1, 0.5], [0.66, 0.5, 1, 1]] },
  purple: { src: vinePurpleImg, ratio: 269 / 240, shape: [[0, 0, 1, 0.38], [0.58, 0.38, 1, 1]] },
} as const;

/**
 * fitVine
 *
 * The largest vine (from `max` down to 56px wide) that can hang from a card's top-right
 * corner without any of its leaves covering something. The right tenth of the painting runs
 * off the card edge, so the hanging part follows it.
 *
 * @param {"green" | "purple"} kind - Which vine.
 * @param {number} W - Card width.
 * @param {Box[]} obstacles - What it must not cover.
 * @param {number} max - Largest width to try.
 * @returns {{ w: number; off: number; parts: Box[] } | null} Its width, how far it runs off the edge and its leafy parts.
 */
function fitVine(kind: keyof typeof VINES, W: number, obstacles: Box[], max: number): { w: number; off: number; parts: Box[] } | null {
  const v = VINES[kind];
  for (let w = Math.round(max); w >= 56; w -= 8) {
    const h = w * v.ratio;
    const off = Math.round(w * 0.12);
    const parts: Box[] = v.shape.map(([l, t, r, b]) => ({ left: W + off - w + l * w, top: t * h, right: Math.min(W, W + off - w + r * w), bottom: b * h }));
    if (!parts.some((p) => hits(p, obstacles, 4))) return { w, off, parts };
  }
  return null;
}

/**
 * FirSprays
 *
 * A leaf or two resting in the corners of a card (Forest theme only), as if they had just
 * fallen there; each sways a little. When the card's top-right corner is free, one of the
 * owner's painted vines hangs there too, sized to the card. Put it as the first child of a card that has the
 * `xm-host` class (positioned in Forest). At most two leaves per card. Each leaf moves
 * toward its corner and shrinks until it clears every word, number, icon and control,
 * and is left out when it cannot. (The name is kept from the earlier fir branches.)
 *
 * @param {SprayPlan[]} plan - Corners to try; left out, chosen from the card's size.
 * @param {number} seed - Changes the leaves (default: one per card).
 * @param {"div" | "li"} as - Use "li" inside a list card (put it last there).
 */
export const FirSprays = ({ plan, seed, as = "div" }: { plan?: SprayPlan[]; seed?: number; as?: "div" | "li" }) => {
  const forest = useForest();
  const dark = useTheme().theme === "dark";
  const ref = useRef<HTMLElement>(null);
  const autoSeed = seedOf(useId());
  const last = useRef("");

  useRemeasure(
    () => {
      const layer = ref.current;
      const card = layer?.parentElement;
      if (!layer || !card) return;
      const W = card.clientWidth;
      const H = card.clientHeight;
      // Text, icons and controls, plus anything with its own fill (bars, chips, inner boxes),
      // so a leaf never sits on a progress bar either.
      // (A layer that fills the whole card, like the money card's colour, is not in the way.)
      const obstacles = [...contentBoxes(card, true), ...filledBoxes(card)].filter((b) => b.right - b.left < W * 0.9 || b.bottom - b.top < H * 0.9);
      // Leaves keep clear of the animals on the card too.
      obstacles.push(...animalBoxes(card));
      const spots = (plan ?? autoPlan(W, H)).slice(0, 2);
      const key = `${dark}/${W}/${H}/${obstacles.map((b) => `${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}`).join(";")}`;
      if (key === last.current) return;
      last.current = key;

      const rn = seeded(seed ?? autoSeed);
      const out: string[] = [];
      // A vine hangs from the top-right corner when it is free (owner, 2026-12-29): one of the
      // two paintings, mixed from card to card, sized to the card; not where a vine or an
      // animal is already.
      if (W >= 150 && H >= 90 && !card.querySelector("[data-fo-vine]:not([data-fo-auto]), [data-fo-corner]")) {
        const kind = (seed ?? autoSeed) % 2 ? "purple" : "green";
        const vine = fitVine(kind, W, obstacles, Math.min(124, W * 0.38));
        if (vine) {
          out.push(
            `<img data-fo-vine data-fo-auto class="fo-animal-img" alt="" draggable="false" src="${VINES[kind].src}" style="position:absolute;top:0;right:-${vine.off}px;width:${vine.w}px;height:auto" />`
          );
          obstacles.push(...vine.parts);
        }
      }
      spots.forEach(([corner, hint], i) => {
        const right = corner[1] === "r";
        const bottom = corner[0] === "b";
        const angle = Math.round(rn() * 360);
        const kind = Math.floor(rn() * 4);
        const delay = i * 3 + Math.round(rn() * 4);
        // Leaves grow a little with the card, from 15 to 20px.
        for (let s = Math.min(20, Math.max(15, hint / 6)); s >= 11; s -= 2) {
          for (const inset of [12, 7, 3]) {
            const box: Box = {
              left: right ? W - inset - s : inset,
              top: bottom ? H - inset - s : inset,
              right: right ? W - inset : inset + s,
              bottom: bottom ? H - inset : inset + s,
            };
            if (hits(box, obstacles, 4)) continue;
            out.push(
              `<span class="fo-rest" style="position:absolute;left:${box.left}px;top:${box.top}px;width:${s}px;height:${s}px;--fo-r:${angle}deg;animation-delay:-${delay}s">${leafSvg(kind, dark)}</span>`
            );
            return;
          }
        }
      });
      // Only our own SVG markup (numbers and fixed colours) goes in here.
      layer.innerHTML = out.join("");
    },
    () => ref.current?.parentElement,
    forest
  );

  if (!forest) return null;
  const Tag = as;
  return (
    <Tag
      ref={ref as React.Ref<HTMLDivElement & HTMLLIElement>}
      data-deco
      data-fir
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    />
  );
};

/** The owner's painted forest banners (given 2026-12-29), never upscaled: phones get the
 *  1672 px painting (over 4 image px per CSS px), PC the 2172 px one. webp, with a jpg for old
 *  browsers. Both fade to the page colour at the bottom already. */
const ART = {
  phone: { light: { webp: bannerPhoneLightWebp, jpg: bannerPhoneLightJpg }, dark: { webp: bannerPhoneDarkWebp, jpg: bannerPhoneDarkJpg } },
  pc: { light: { webp: bannerPcLightWebp, jpg: bannerPcLightJpg }, dark: { webp: bannerPcDarkWebp, jpg: bannerPcDarkJpg } },
};

/**
 * ForestFall
 *
 * A few leaves falling slowly over the banner, each swaying and turning at its own pace and
 * fading out before the cards; at night fewer leaves, a few softly glowing fireflies drifting
 * and a few bats of different sizes crossing the sky each way now and then. Still (scattered over the banner) when
 * Animations are off or the phone asks for reduced motion.
 *
 * @param {number} count - How many leaves.
 * @param {number} height - The banner's height (px): leaves fall that far.
 * @param {boolean} dark - Night colours (and the night creatures).
 * @param {boolean} wide - The PC banner (a few more fireflies).
 */
const ForestFall = ({ count, height, dark, wide }: { count: number; height: number; dark: boolean; wide: boolean }) => {
  const rn = seeded(count * 13 + height);
  // At night half the leaves make room for a few glowing fireflies and one bat.
  const leafCount = dark ? Math.ceil(count / 2) : count;
  const flies = dark
    ? Array.from({ length: wide ? 5 : 3 }, (_, i) => ({
        x: 8 + ((i + 0.3 + rn() * 0.4) / (wide ? 5 : 3)) * 84,
        y: Math.round(height * (0.3 + rn() * 0.45)),
        dur: 13 + Math.round(rn() * 7),
        delay: Math.round(rn() * 12),
        src: i % 2 ? fireflyBImg : fireflyAImg,
      }))
    : [];
  // A few bats of different sizes cross the sky now and then, some each way, at their own
  // heights and times (never all at once).
  const bats = dark
    ? Array.from({ length: wide ? 4 : 3 }, (_, i) => ({
        back: i % 2 === 1,
        size: [30, 22, 26, 18][i],
        top: Math.round(height * [0.1, 0.24, 0.16, 0.32][i]),
        x: [62, 28, 80, 45][i],
        dur: [46, 58, 52, 64][i],
        delay: [8, 30, 44, 18][i],
      }))
    : [];
  const leaves = Array.from({ length: leafCount }, (_, i) => ({
    x: ((i + 0.2 + rn() * 0.6) / leafCount) * 100,
    size: 13 + Math.round(rn() * 6),
    rest: Math.round(height * (0.12 + rn() * 0.6)),
    dur: 14 + Math.round(rn() * 9),
    delay: Math.round(rn() * 20),
    kind: Math.floor(rn() * 4),
    r: Math.round(rn() * 360),
  }));
  return (
    <div
      data-fo-fall
      data-deco
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden md:rounded-t-[40px]"
      style={{ height }}
    >
      {leaves.map((l, i) => (
        <span key={i} className="absolute top-0" style={{ left: `${l.x}%` }}>
          <span
            className="fo-fall block"
            style={
              {
                width: l.size,
                height: l.size,
                "--fo-rest": `${l.rest}px`,
                "--fo-end": `${height - 10}px`,
                "--fo-r": `${l.r}deg`,
                animationDuration: `${l.dur}s`,
                animationDelay: `-${l.delay}s`,
              } as React.CSSProperties
            }
            dangerouslySetInnerHTML={{ __html: leafSvg(l.kind, dark) }}
          />
        </span>
      ))}
      {flies.map((f, i) => (
        <span
          key={`f${i}`}
          className="fo-firefly absolute"
          style={{ left: `${f.x}%`, top: f.y, animationDuration: `${f.dur}s, ${3 + (i % 3)}s`, animationDelay: `-${f.delay}s, -${i}s` }}
        >
          <img src={f.src} alt="" draggable={false} decoding="async" className="block h-[13px] w-[14px]" />
        </span>
      ))}
      {bats.map((b, i) => (
        <span
          key={`b${i}`}
          className={`absolute ${b.back ? "fo-bat-back" : "fo-bat"}`}
          style={{ top: b.top, left: `${b.x}%`, animationDuration: `${b.dur}s`, animationDelay: `-${b.delay}s` }}
        >
          <Critter
            name="bat"
            shadow={false}
            className="fo-bat-bob block"
            style={{ width: b.size, height: Math.round((b.size * 30) / 64), animationDuration: `${1.5 + (i % 3) * 0.3}s` }}
          />
        </span>
      ))}
    </div>
  );
};

/**
 * useScreenHeight
 *
 * The window's height in px, kept up to date while `on` (for the PC banner's height).
 *
 * @param {boolean} on - Listen only while the Forest theme is shown.
 * @returns {number} The height.
 */
function useScreenHeight(on: boolean): number {
  const [h, setH] = useState(() => (typeof window === "undefined" ? 800 : window.innerHeight));
  useEffect(() => {
    if (!on) return;
    const update = () => setH(window.innerHeight);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [on]);
  return h;
}

/**
 * ForestScene
 *
 * The owner's painted forest at the top of every page: a band across the width that fades
 * softly into the page, with a few leaves falling over it. It scrolls away with the page.
 * On PC it reaches down to about half the screen; phone Home gets a 290px band, other phone
 * pages and the login card a shorter one.
 * Put it first in `<main>` (or a page's own frame); it sits behind the page.
 *
 * @param {"home" | "page" | "login"} variant - Home gets the taller band.
 * @param {string} routeKey - The page path (a new page starts a fresh band).
 */
export const ForestScene = ({ variant, routeKey }: { variant: "home" | "page" | "login"; routeKey?: string }) => {
  const on = useForest();
  const dark = useTheme().theme === "dark";
  const isDesktop = useIsDesktop();
  const screenH = useScreenHeight(on);
  if (!on) return null;
  const wide = isDesktop && variant !== "login";
  const art = ART[wide ? "pc" : "phone"][dark ? "dark" : "light"];
  // PC: the painting reaches down to about half the screen (owner, 2026-12-29), never less
  // than before.
  const height = wide
    ? Math.max(variant === "home" ? 320 : 230, Math.round(screenH * 0.5))
    : variant === "home"
      ? 290
      : variant === "login"
        ? 300
        : 200;
  const fade = "linear-gradient(to bottom, #000 0%, #000 55%, transparent 96%)";
  // Phone Home at night: the painting sits 52px lower, so the moon shows to the right of the
  // page title instead of behind the round buttons (owner, 2026-12-29). The strip above it is
  // the painting's own top sky colour, and the painting's top edge blends into it.
  const drop = variant === "home" && !isDesktop && dark ? 52 : 0;
  const topBlend = "linear-gradient(to bottom, transparent 0, #000 28px)";
  return (
    <>
      <div
        key={routeKey}
        data-fo-behind
        data-deco
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden md:rounded-t-[40px]"
        style={{ height, WebkitMaskImage: fade, maskImage: fade, background: drop ? "#0d3241" : undefined }}
      >
        <div className="h-full w-full" style={drop ? { transform: `translateY(${drop}px)`, WebkitMaskImage: topBlend, maskImage: topBlend } : undefined}>
          <picture>
            <source type="image/webp" srcSet={art.webp} />
            <img src={art.jpg} alt="" decoding="async" draggable={false} className="h-full w-full object-cover object-top" />
          </picture>
        </div>
      </div>
      <ForestFall key={`f${routeKey}`} count={variant === "home" ? (isDesktop ? 10 : 6) : isDesktop ? 6 : 4} height={height} dark={dark} wide={wide} />
    </>
  );
};

/** The owner's painted forest animals (given 2026-12-29), cut out without their grass, shown
 *  small (`w` CSS px wide) from webp files at twice that size. `ratio` is height / width. */
const ANIMALS = {
  squirrel: { src: squirrelImg, w: 40, ratio: 97 / 96 },
  bird: { src: birdImg, w: 24, ratio: 64 / 56 },
  owl: { src: owlImg, w: 24, ratio: 64 / 56 },
  butterfly: { src: butterflyImg, w: 14, ratio: 1 },
  fox: { src: foxImg, w: 54, ratio: 91 / 112 },
  rabbit: { src: rabbitImg, w: 30, ratio: 116 / 80 },
  fawn: { src: fawnImg, w: 42, ratio: 96 / 92 },
  hedgehog: { src: hedgehogImg, w: 42, ratio: 69 / 88 },
  raccoon: { src: raccoonImg, w: 40, ratio: 82 / 84 },
  frog: { src: frogImg, w: 44, ratio: 66 / 88 },
  bat: { src: batImg, w: 32, ratio: 30 / 64 },
  lunaMoth: { src: lunaMothImg, w: 18, ratio: 24 / 36 },
};

/** One of the Forest animals. */
export type AnimalName = keyof typeof ANIMALS;

/**
 * Critter
 *
 * One animal picture with a very soft shadow under it (dimmer in dark mode, by CSS).
 *
 * @param {AnimalName} name - Which animal.
 * @param {string} className - Position classes.
 * @param {React.CSSProperties} style - Position styles.
 * @param {boolean} shadow - Draw the soft shadow under it.
 */
const Critter = ({ name, className = "", style, shadow = true }: { name: AnimalName; className?: string; style?: React.CSSProperties; shadow?: boolean }) => {
  const a = ANIMALS[name];
  return (
    <span
      data-fo-animal
      data-deco
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ width: a.w, height: Math.round(a.w * a.ratio), ...style }}
    >
      {shadow && <span className="fo-shadow" />}
      <img src={a.src} alt="" draggable={false} decoding="async" className="fo-animal-img relative block h-full w-full" />
    </span>
  );
};

/**
 * ForestAnimal
 *
 * A small painted animal in a card (Forest theme only). By default it is placed in the
 * first of `corners` that is free: it measures the card, like the leaves, and never covers
 * text, numbers, icons, buttons, bars or fields; with no free corner it is left out. Put it
 * as a direct child of a card that has the `xm-host` class. With `inline` it is simply shown
 * where it is put (above an empty-list message, for example).
 *
 * @param {AnimalName} name - Which animal.
 * @param {Corner[]} corners - Corners to try, in order (default: top-right, then bottom-right).
 * @param {boolean} inline - Show it in the flow instead of in a corner.
 */
export const ForestAnimal = ({ name, corners = ["tr", "br"], inline = false }: { name: AnimalName; corners?: Corner[]; inline?: boolean }) => {
  const forest = useForest();
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef("");

  useRemeasure(
    () => {
      const el = ref.current;
      const card = el?.parentElement;
      if (inline || !el || !card) return;
      const W = card.clientWidth;
      const H = card.clientHeight;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const obstacles = [...contentBoxes(card, true), ...filledBoxes(card)].filter((b) => b.right - b.left < W * 0.9 || b.bottom - b.top < H * 0.9);
      const key = `${W}/${H}/${obstacles.map((b) => `${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}`).join(";")}`;
      if (key === last.current) return;
      last.current = key;
      for (const c of corners) {
        const right = c[1] === "r";
        const bottom = c[0] === "b";
        for (const inset of [14, 10]) {
          const box: Box = {
            left: right ? W - inset - w : inset,
            top: bottom ? H - inset - h : inset,
            right: right ? W - inset : inset + w,
            bottom: bottom ? H - inset : inset + h,
          };
          if (hits(box, obstacles, 4)) continue;
          el.style.left = `${box.left}px`;
          el.style.top = `${box.top}px`;
          el.style.visibility = "visible";
          return;
        }
      }
      el.style.visibility = "hidden";
    },
    () => ref.current?.parentElement,
    forest && !inline
  );

  if (!forest) return null;
  if (inline) return <Critter name={name} className="relative mx-auto my-1 block flex-none" />;
  const a = ANIMALS[name];
  return (
    <span ref={ref} data-fo-animal data-fo-corner data-deco aria-hidden="true" className="pointer-events-none absolute z-[2]" style={{ visibility: "hidden", width: a.w, height: Math.round(a.w * a.ratio) }}>
      <Critter name={name} className="absolute inset-0" />
    </span>
  );
};

/** A point of the line chart: across the chart (0 to 100%) and down from its top (px). */
export interface ChartSpot {
  x: number;
  y: number;
}

/**
 * ForestChartPals
 *
 * Forest animals on the daily line chart: a bird (an owl at night) perched on the highest
 * point of the right half of the line, so it follows the data, and a small butterfly (a luna
 * moth at night) fluttering slowly above the lowest stretch of the rest. Under the chart's tooltip, never
 * in the way of a tap. Nothing in other themes, or with too few points.
 *
 * @param {ChartSpot[]} pts - The line's points.
 */
export const ForestChartPals = ({ pts }: { pts: ChartSpot[] }) => {
  const forest = useForest();
  const dark = useTheme().theme === "dark";
  if (!forest || pts.length < 4) return null;
  const n = pts.length;
  // The last point carries the tooltip, so the bird sits on another one.
  let perch = Math.floor(n / 2);
  for (let i = perch; i <= n - 2; i++) if (pts[i].y < pts[perch].y) perch = i;
  // The butterfly: where the line stays lowest over a few points (so the space above it is
  // empty), away from the bird and the tooltip, a little above the highest of those points.
  let low = -1;
  let lowTop = 0;
  for (let i = 1; i <= n - 3; i++) {
    if (Math.abs(i - perch) < 4) continue;
    let top = Infinity;
    for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) top = Math.min(top, pts[j].y);
    if (top > lowTop) {
      lowTop = top;
      low = i;
    }
  }
  const bird = dark ? "owl" : "bird";
  return (
    <>
      <Critter
        name={bird}
        className="absolute z-[1]"
        style={{ left: `${pts[perch].x}%`, top: pts[perch].y + 1, transform: "translate(-55%, -100%)" }}
      />
      {low >= 0 && lowTop > 40 && (
        <span className="pointer-events-none absolute z-[1]" style={{ left: `${pts[low].x}%`, top: lowTop - 30 }}>
          <Critter name={dark ? "lunaMoth" : "butterfly"} shadow={false} className="fo-flutter block" />
        </span>
      )}
    </>
  );
};

/**
 * ForestVine
 *
 * The owner's painted vine hanging from a card's top-right corner, inside its rounded corner
 * (Forest theme only; a little dimmer at night). It measures the card and takes the largest
 * size at which no leaf covers text, numbers, bars, icons or buttons, or is left out. Put it
 * as a direct child of a card that has the `xm-host` class.
 */
export const ForestVine = () => {
  const forest = useForest();
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef("");

  useRemeasure(
    () => {
      const layer = ref.current;
      const card = layer?.parentElement;
      const img = layer?.firstElementChild as HTMLImageElement | null;
      if (!layer || !card || !img) return;
      const W = card.clientWidth;
      const H = card.clientHeight;
      const obstacles = [...contentBoxes(card, true), ...filledBoxes(card)].filter((b) => b.right - b.left < W * 0.9 || b.bottom - b.top < H * 0.9);
      const key = `${W}/${H}/${obstacles.map((b) => `${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}`).join(";")}`;
      if (key === last.current) return;
      last.current = key;
      const vine = fitVine("green", W, obstacles, 124);
      if (!vine || vine.w < 72) {
        img.style.visibility = "hidden";
        return;
      }
      img.style.width = `${vine.w}px`;
      img.style.right = `-${vine.off}px`;
      img.style.visibility = "visible";
    },
    () => ref.current?.parentElement,
    forest
  );

  if (!forest) return null;
  return (
    <div ref={ref} data-deco aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden rounded-[inherit]">
      <img
        data-fo-animal
        data-fo-vine
        src={vineImg}
        alt=""
        draggable={false}
        decoding="async"
        className="fo-animal-img absolute right-0 top-0 h-auto"
        style={{ width: 96, visibility: "hidden" }}
      />
    </div>
  );
};
