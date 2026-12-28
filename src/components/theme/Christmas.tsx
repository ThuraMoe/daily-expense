import { useEffect, useId, useLayoutEffect, useRef } from "react";

import { useAppearance, useChristmas } from "@/context/AppearanceContext";
import { useTheme } from "@/context/ThemeContext";
import {
  bells,
  categoryLights,
  categorySnow,
  flake,
  garland,
  hashSeed,
  homeSceneLeft,
  homeSceneRight,
  pageSceneLeft,
  pageSceneRight,
  panelScene,
  santaHat,
  seeded,
  snowCap,
  snowHills,
  sprig,
} from "@/theme/christmas/art";
import { fluentIcon, type FluentName } from "@/theme/christmas/fluent";
import { contentBoxes, hits, largestGap, svgId, type Box } from "./measure";

/*
 * Christmas decorations (TASK-034). Each one renders nothing unless the Christmas theme
 * is shown, never takes taps (pointer-events: none), is hidden from screen readers, and
 * measures the page so it only sits in free space: never over text, amounts or buttons.
 * Artwork: src/theme/christmas/art.ts (ported from the approved mockups).
 */

/**
 * useRemeasure
 *
 * Runs a measuring function after every render and whenever the element it watches
 * changes size, so decoration follows the layout.
 *
 * @param {() => void} run - Measures and draws.
 * @param {React.RefObject<Element | null>} watch - Element (usually the decoration's host) to watch.
 * @param {boolean} on - Whether to run at all.
 */
export function useRemeasure(run: () => void, watch: () => Element | null | undefined, on: boolean) {
  const runRef = useRef(run);
  runRef.current = run;
  useLayoutEffect(() => {
    if (on) runRef.current();
  });
  useEffect(() => {
    if (!on) return;
    const el = watch();
    if (!el) return;
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => runRef.current());
    });
    ro.observe(el);
    const late = window.setTimeout(() => runRef.current(), 400);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(late);
    };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * ChristmasDefs
 *
 * Shared SVG gradients for the Christmas artwork (gold and red baubles, berries, bells,
 * ribbon, Santa hat). Rendered once at the root while the theme is shown.
 */
export const ChristmasDefs = () => {
  if (!useChristmas()) return null;
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
      <defs>
        <radialGradient id="xm-gold" cx=".35" cy=".3">
          <stop offset="0" stopColor="#fff1c2" />
          <stop offset=".45" stopColor="#d9b35a" />
          <stop offset="1" stopColor="#8a6420" />
        </radialGradient>
        <radialGradient id="xm-red" cx=".35" cy=".3">
          <stop offset="0" stopColor="#ff8a8a" />
          <stop offset=".45" stopColor="#b3182d" />
          <stop offset="1" stopColor="#5a0812" />
        </radialGradient>
        <radialGradient id="xm-berry" cx=".35" cy=".3">
          <stop offset="0" stopColor="#ff6b6b" />
          <stop offset="1" stopColor="#a3111f" />
        </radialGradient>
        <radialGradient id="xm-rb" cx=".35" cy=".3">
          <stop offset="0" stopColor="#ff7b7b" />
          <stop offset="1" stopColor="#a3111f" />
        </radialGradient>
        <radialGradient id="xm-jgold" cx=".35" cy=".3">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset=".5" stopColor="#dcb24f" />
          <stop offset="1" stopColor="#8a6420" />
        </radialGradient>
        <linearGradient id="xm-bellg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9a6" />
          <stop offset=".45" stopColor="#d8a640" />
          <stop offset="1" stopColor="#8a5c14" />
        </linearGradient>
        <linearGradient id="xm-ribbon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff4a5c" />
          <stop offset="1" stopColor="#a30d25" />
        </linearGradient>
        <linearGradient id="xm-hatr" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e8434f" />
          <stop offset="1" stopColor="#9a0f22" />
        </linearGradient>
      </defs>
    </svg>
  );
};

/** Pieces of the falling snow: left (%), size (px), duration and delay (s), drift (px), opacity. */
const FALLING = (() => {
  const r = seeded(41);
  return Array.from({ length: 16 }, () => ({
    left: r() * 100,
    size: 3 + r() * 4,
    duration: 11 + r() * 9,
    delay: -r() * 20,
    drift: (r() - 0.5) * 60,
    opacity: 0.45 + r() * 0.45,
  }));
})();

/**
 * FallingSnow
 *
 * A gentle falling-snow animation behind the page: a few soft flakes drifting down.
 * Only while the Christmas theme is shown and animations may run (Animations setting
 * on and the phone does not ask for reduced motion; CSS also hides it then).
 */
export const FallingSnow = () => {
  const christmas = useChristmas();
  const { motion } = useAppearance();
  if (!christmas || !motion) return null;
  return (
    <div data-xm-falling data-xm-behind data-deco aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {FALLING.map((p, i) => (
        <span
          key={i}
          className="absolute -top-4 block rounded-full bg-white shadow-[0_0_3px_rgba(120,140,170,0.7)] dark:shadow-none"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size,
              opacity: p.opacity,
              "--xm-drift": `${p.drift.toFixed(0)}px`,
              animation: `xm-fall ${p.duration.toFixed(1)}s linear ${p.delay.toFixed(1)}s infinite, xm-sway ${(p.duration / 3).toFixed(1)}s ease-in-out ${p.delay.toFixed(1)}s infinite`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

/**
 * TopScene
 *
 * The scene at the top of a page, behind the title and the top of the first card:
 * a cream (dark: wine) fade, pine branches in both corners with berries, and either
 * hanging baubles at the right of the title (Home) or gold bells with a red bow and
 * holly in the free space between the title and the buttons (other pages; measured).
 *
 * @param {"home" | "page"} variant - Home's bigger scene or the smaller one.
 * @param {string} routeKey - Changes when the page changes, to measure again.
 */
export const TopScene = ({ variant, routeKey }: { variant: "home" | "page"; routeKey: string }) => {
  const christmas = useChristmas();
  const hostRef = useRef<HTMLDivElement>(null);
  const bellsRef = useRef<SVGSVGElement>(null);
  const home = variant === "home";
  const height = home ? 270 : 150;

  // Bells: in the widest free space of the title row (between the title and the buttons).
  const measure = () => {
    const host = hostRef.current;
    const svg = bellsRef.current;
    const main = host?.parentElement;
    if (!host || !main) return;
    const row = Array.from(main.querySelectorAll<HTMLElement>("[data-topbar-row]")).find((e) => e.offsetParent);
    const mr = host.getBoundingClientRect();
    // Gold sparkle dots never sit on the title row or a heading in the scene's height.
    const near = [row, ...Array.from(main.querySelectorAll<HTMLElement>("h1, h2"))].filter(
      (e): e is HTMLElement => !!e && !!e.offsetParent && e.getBoundingClientRect().top < mr.top + height
    );
    const keepOut: Box[] = near.flatMap((e) => {
      const er = e.getBoundingClientRect();
      const dx = er.left - mr.left;
      const dy = er.top - mr.top;
      return contentBoxes(e).map((b) => ({ left: b.left + dx, top: b.top + dy, right: b.right + dx, bottom: b.bottom + dy }));
    });
    for (const c of Array.from(host.querySelectorAll<SVGCircleElement>('circle[fill="#f3d48a"]'))) {
      const cr = c.getBoundingClientRect();
      const box = { left: cr.left - mr.left, top: cr.top - mr.top, right: cr.right - mr.left, bottom: cr.bottom - mr.top };
      c.style.display = hits(box, keepOut, 3) ? "none" : "";
    }
    if (!svg || home) return;
    svg.style.display = "none";
    if (!row) return;
    const rr = row.getBoundingClientRect();
    const boxes = contentBoxes(row).filter((b) => b.bottom - b.top < 80);
    // The row's right edge counts as an end, so a title with nothing to its right still gets bells.
    boxes.push({ left: rr.width, top: 0, right: rr.width + 1, bottom: rr.height });
    const gap = largestGap(boxes, 0, rr.height);
    if (!gap || gap.b - gap.a < 58) return;
    const scale = Math.min(1, (gap.b - gap.a - 8) / 84);
    const cx = rr.left - mr.left + (gap.a + gap.b) / 2;
    svg.style.display = "block";
    svg.style.left = `${cx - 45 * scale}px`;
    svg.style.top = `${Math.max(0, rr.top - mr.top - 12)}px`;
    svg.style.width = `${90 * scale}px`;
    svg.style.height = `${80 * scale}px`;
  };
  useRemeasure(measure, () => hostRef.current?.parentElement, christmas);

  // The page's heading often appears after its data loads, without the page changing size:
  // measure again (once per frame at most) when the page's content changes.
  const remeasure = useRef(measure);
  remeasure.current = measure;
  useEffect(() => {
    const main = hostRef.current?.parentElement;
    if (!christmas || !main) return;
    let frame = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => remeasure.current());
    });
    mo.observe(main, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [christmas, routeKey]);

  if (!christmas) return null;
  return (
    <div
      ref={hostRef}
      key={routeKey}
      data-xm-behind
      data-deco
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden md:rounded-t-[40px]"
      style={{
        height,
        background: `linear-gradient(to bottom, var(--xm-scene-a) 0%, var(--xm-scene-b) ${home ? 75 : 60}%, var(--xm-scene-c) 100%)`,
      }}
    >
      <svg
        className="absolute left-0 top-0"
        width={home ? 130 : 120}
        height={height}
        viewBox={`0 0 ${home ? 130 : 120} ${height}`}
        dangerouslySetInnerHTML={{ __html: home ? homeSceneLeft() : pageSceneLeft() }}
      />
      <svg
        className="absolute right-0 top-0"
        width={home ? 210 : 200}
        height={height}
        viewBox={`${home ? 180 : 190} 0 ${home ? 210 : 200} ${height}`}
        dangerouslySetInnerHTML={{ __html: home ? homeSceneRight() : pageSceneRight() }}
      />
      {!home && (
        <svg
          ref={bellsRef}
          className="absolute"
          style={{ display: "none" }}
          viewBox="-45 -10 90 80"
          dangerouslySetInnerHTML={{ __html: bells() }}
        />
      )}
    </div>
  );
};

/**
 * SnowCap
 *
 * Soft, bumpy snow with a few short, thin icicles on a card's top edge, from the middle
 * to the right corner (or, with side "left", from the left corner to the middle, as on
 * buttons). Put it inside the card (the card needs `relative` or `xm-host`). It measures where the
 * first text, icon or button starts in that half of the card and stops 3px above it;
 * on a card whose text is close to the top, the snow mostly rises above the card and
 * has no icicles.
 *
 * @param {"right" | "left"} side - Which half of the top edge.
 * @param {number} rise - Height of the bumps (1 = normal; lower when something sits just above the card).
 * @param {number} seed - Changes the bumps.
 */
export const SnowCap = ({ side = "right", rise = 1, seed = 11 }: { side?: "right" | "left"; rise?: number; seed?: number }) => {
  const christmas = useChristmas();
  const ref = useRef<SVGSVGElement>(null);
  const id = svgId(useId());
  const last = useRef("");

  useRemeasure(
    () => {
      const svg = ref.current;
      const card = svg?.parentElement;
      if (!svg || !card) return;
      const W = Math.round(card.getBoundingClientRect().width);
      if (W < 40) return;
      const X0 = W * 0.5;
      let textTop = 60;
      for (const b of contentBoxes(card)) {
        const inHalf = side === "right" ? b.right > X0 - 6 : b.left < X0 + 6;
        if (inHalf && b.top > -2) textTop = Math.min(textTop, b.top);
      }
      const maxDrop = Math.max(6, textTop - 3);
      const key = `${W}/${maxDrop}`;
      if (key === last.current) return;
      last.current = key;
      const { svg: html, E } = snowCap(W, maxDrop, seed, id, rise);
      svg.setAttribute("width", String(W));
      svg.setAttribute("height", String(E + 40));
      svg.setAttribute("viewBox", `0 0 ${W} ${E + 40}`);
      svg.style.top = `-${E}px`;
      svg.innerHTML = side === "left" ? `<g transform="translate(${W} 0) scale(-1 1)">${html}</g>` : html;
    },
    () => ref.current?.parentElement,
    christmas
  );

  if (!christmas) return null;
  return (
    <svg
      ref={ref}
      data-deco
      data-snow-cap
      aria-hidden="true"
      className="pointer-events-none absolute left-0 z-[4] overflow-visible"
      style={{ filter: "drop-shadow(0 2px 3px var(--xm-snow-shadow))" }}
    />
  );
};

/**
 * GoldBorder
 *
 * The thin gold inner line of the Christmas money cards. Put it inside the card.
 *
 * @param {number} inset - Distance from the card's edge (px).
 * @param {number} radius - Corner radius (px).
 */
export const GoldBorder = ({ inset = 7, radius = 22 }: { inset?: number; radius?: number }) => {
  if (!useChristmas()) return null;
  return (
    <div
      data-deco
      data-gold-border
      aria-hidden="true"
      className="pointer-events-none absolute z-[5] border border-[rgba(233,200,128,0.6)]"
      style={{ inset, borderRadius: radius }}
    />
  );
};

/**
 * RowDeco
 *
 * A small pale snowflake or holly sprig at a random spot in the free space of a row
 * (between the name and the amount), on about `density` of the rows. Random per row
 * but stable (seeded by the row's id). Rows with a small gap get none. Put it inside
 * the row (the row needs `relative` or `xm-host`).
 *
 * @param {string} seed - The row's id.
 * @param {number} density - Share of rows that get a decoration (0 to 1).
 * @param {"mixed" | "bells"} kind - Snowflakes and holly, or small gold bells.
 */
export const RowDeco = ({ seed, density = 0.5, kind = "mixed" }: { seed: string; density?: number; kind?: "mixed" | "bells" }) => {
  const christmas = useChristmas();
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef("");

  useRemeasure(
    () => {
      const el = ref.current;
      const row = el?.parentElement;
      if (!el || !row) return;
      const r = seeded(hashSeed(seed));
      if (kind === "mixed" && r() > density) {
        el.innerHTML = "";
        return;
      }
      const rr = row.getBoundingClientRect();
      const rh = rr.height;
      // The row's right edge ends the free space too (rows whose text is all on the left).
      const gap = largestGap([...contentBoxes(row), { left: rr.width, top: 0, right: rr.width + 1, bottom: rh }], 4, rh - 4);
      const space = gap ? gap.b - gap.a - 32 : 0;
      const pick = r();
      const sizeW = kind === "bells" ? 34 : pick < 0.3 ? 34 * (0.95 + r() * 0.3) : 13 + r() * 9;
      const sizeH = kind === "bells" ? 30 : pick < 0.3 ? sizeW * (20 / 34) : sizeW;
      const pos = r();
      const yr = r();
      if (!gap || space < sizeW) {
        el.innerHTML = "";
        last.current = "";
        return;
      }
      const x = gap.a + 16 + (space - sizeW) * pos;
      const y = Math.max(2, Math.min(rh - sizeH - 2, rh / 2 - sizeH / 2 + (yr - 0.5) * Math.min(14, rh - sizeH - 4)));
      const key = `${x.toFixed(0)}/${y.toFixed(0)}`;
      if (key === last.current) return;
      last.current = key;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.innerHTML =
        kind === "bells"
          ? `<svg width="34" height="30" viewBox="-45 -12 90 80">${bells()}</svg>`
          : pick < 0.3
          ? `<svg width="${sizeW.toFixed(1)}" height="${sizeH.toFixed(1)}" viewBox="0 0 34 20">${sprig()}</svg>`
          : `<svg width="${sizeW.toFixed(1)}" height="${sizeW.toFixed(1)}" viewBox="-10 -10 20 20" style="opacity:${(0.75 + yr * 0.25).toFixed(2)}">${flake()}</svg>`;
    },
    () => ref.current?.parentElement,
    christmas
  );

  if (!christmas) return null;
  return <span ref={ref} data-deco aria-hidden="true" className="pointer-events-none absolute z-0 block leading-none" />;
};

/**
 * Garland
 *
 * A dense pine garland with red berries and small gold and red baubles across the
 * bottom of the last card of a list. Put it at the end of the card (the card needs
 * `relative`): it adds room under the list and draws the garland there, clipped by
 * the card's round corners.
 *
 * @param {boolean} fixed - Draw it at the bottom of the screen, just above the phone
 *   tab bar, instead of in the card (the category page with a short list).
 */
export const Garland = ({ fixed = false }: { fixed?: boolean }) => {
  const christmas = useChristmas();
  const ref = useRef<SVGSVGElement>(null);
  const last = useRef(0);

  useRemeasure(
    () => {
      const svg = ref.current;
      const box = svg?.parentElement;
      if (!svg || !box) return;
      const W = Math.round(box.getBoundingClientRect().width);
      if (!W || W === last.current) return;
      last.current = W;
      svg.setAttribute("width", String(W));
      svg.setAttribute("viewBox", `0 0 ${W} 64`);
      svg.innerHTML = garland(W);
    },
    () => ref.current?.parentElement,
    christmas
  );

  if (!christmas) return null;
  const art = <svg ref={ref} height="64" className="absolute bottom-0 left-0 block" />;
  if (fixed)
    return (
      <div
        data-deco
        data-garland
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-20 h-16 overflow-hidden md:hidden"
      >
        {art}
      </div>
    );
  return (
    <>
      <div aria-hidden="true" className="h-[54px]" />
      <div
        data-deco
        data-garland
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 overflow-hidden"
        style={{ borderBottomLeftRadius: "inherit", borderBottomRightRadius: "inherit" }}
      >
        {art}
      </div>
    </>
  );
};

/**
 * CategoryDeco
 *
 * The Home "By category" card's decoration: a string of small lights sagging from the
 * middle of the top edge to the right edge with two gold jingle bells (above the chart,
 * right of the title), and a snow scene with snowy fir trees along the bottom (the card
 * gets extra room so nothing covers the legend or the total). The lights twinkle slowly
 * while animations may run. Put it at the end of the card (the card needs `relative` or `xm-host`).
 */
export const CategoryDeco = () => {
  const christmas = useChristmas();
  const { theme } = useTheme();
  const dark = theme === "dark";
  const top = useRef<SVGSVGElement>(null);
  const bottom = useRef<SVGSVGElement>(null);
  const last = useRef("");

  useRemeasure(
    () => {
      const card = top.current?.parentElement;
      if (!card || !top.current || !bottom.current) return;
      const w = Math.round(card.getBoundingClientRect().width);
      if (!w || `${w}/${dark}` === last.current) return;
      last.current = `${w}/${dark}`;
      top.current.setAttribute("width", String(w));
      top.current.setAttribute("viewBox", `0 0 ${w} 96`);
      top.current.innerHTML = categoryLights(w, dark);
      bottom.current.setAttribute("width", String(w));
      bottom.current.setAttribute("viewBox", `0 0 ${w} 118`);
      bottom.current.innerHTML = categorySnow(w, dark);
    },
    () => top.current?.parentElement,
    christmas
  );

  if (!christmas) return null;
  return (
    <>
      <svg ref={top} data-deco aria-hidden="true" height="96" className="pointer-events-none absolute left-0 top-0 z-[2] block" />
      <div aria-hidden="true" className="h-[70px] md:h-[60px]" />
      <div
        data-deco
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[118px] overflow-hidden"
        style={{ borderBottomLeftRadius: "inherit", borderBottomRightRadius: "inherit" }}
      >
        <svg ref={bottom} height="118" className="absolute bottom-0 left-0 block" />
      </div>
    </>
  );
};

/**
 * SnowHills
 *
 * Two layers of soft snow hills with nine snow-covered pine trees and a few snow dots,
 * at the very bottom of a page (under the last card); fades out at the bottom.
 */
export const SnowHills = () => {
  const christmas = useChristmas();
  const { theme } = useTheme();
  const dark = theme === "dark";
  const ref = useRef<SVGSVGElement>(null);
  const last = useRef("");

  useRemeasure(
    () => {
      const box = ref.current?.parentElement;
      if (!box || !ref.current) return;
      const W = Math.round(box.getBoundingClientRect().width);
      if (!W || `${W}/${dark}` === last.current) return;
      last.current = `${W}/${dark}`;
      ref.current.setAttribute("width", String(W));
      ref.current.setAttribute("viewBox", `0 0 ${W} 120`);
      ref.current.innerHTML = snowHills(W, 120, dark);
    },
    () => ref.current?.parentElement,
    christmas
  );

  if (!christmas) return null;
  return (
    <div
      data-deco
      data-snow-hills
      aria-hidden="true"
      className="pointer-events-none relative -mx-4 -mb-1.5 mt-1.5 h-[120px] sm:-mx-[18px] md:mx-0 md:rounded-b-[32px]"
      style={{
        WebkitMaskImage: "linear-gradient(to bottom, #000 80%, transparent)",
        maskImage: "linear-gradient(to bottom, #000 80%, transparent)",
      }}
    >
      <svg ref={ref} height="120" className="block overflow-visible" />
    </div>
  );
};

/**
 * SantaHat
 *
 * A small Santa hat, tilted, on the top-left of a round photo or icon. Put it inside
 * the photo's box (the box needs `relative` or `xm-host`).
 *
 * @param {string} className - Size and place, e.g. "-left-3 -top-5 w-[46px]".
 */
export const SantaHat = ({ className = "-left-3 -top-5 w-[46px]" }: { className?: string }) => {
  if (!useChristmas()) return null;
  return (
    <svg
      data-deco
      data-santa-hat
      aria-hidden="true"
      viewBox="0 0 46 40"
      className={`pointer-events-none absolute z-[3] -rotate-[24deg] ${className}`}
      dangerouslySetInnerHTML={{ __html: santaHat() }}
    />
  );
};

/**
 * PanelScene
 *
 * The small scene at the top of a panel or box: pine branches at the right, berries,
 * two baubles and small gold bells, between the title and the close button. Put it at
 * the top of the panel (the panel needs `relative` or `xm-host`); the panel's content must sit above it.
 */
export const PanelScene = () => {
  if (!useChristmas()) return null;
  return (
    <svg
      data-deco
      data-xm-behind
      aria-hidden="true"
      width="300"
      height="130"
      viewBox="90 0 300 120"
      className="pointer-events-none absolute right-0 top-0 z-0 overflow-hidden"
      style={{ borderTopRightRadius: "inherit" }}
      dangerouslySetInnerHTML={{ __html: panelScene() }}
    />
  );
};

/**
 * FreeFlakes
 *
 * Small snowflakes (7–14px) scattered only in free space of a panel or page: never on
 * text, buttons, fields or cards. Put it inside the area (the area needs `relative` or `xm-host`).
 *
 * @param {number} count - How many flakes at most.
 * @param {number} seed - Changes where they go.
 */
export const FreeFlakes = ({ count = 30, seed = 5 }: { count?: number; seed?: number }) => {
  const christmas = useChristmas();
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef("");

  useRemeasure(
    () => {
      const el = ref.current;
      const host = el?.parentElement;
      if (!el || !host) return;
      const W = host.clientWidth;
      const H = host.scrollHeight;
      const blocked = contentBoxes(host, true);
      const key = `${W}/${H}/${blocked.length}`;
      if (key === last.current) return;
      last.current = key;
      const r = seeded(seed);
      const placed: Box[] = [];
      let html = "";
      for (let tries = 0; tries < count * 12 && placed.length < count; tries++) {
        const s = 7 + r() * 7;
        const x = r() * (W - s);
        const y = r() * (H - s);
        const box = { left: x, top: y, right: x + s, bottom: y + s };
        if (hits(box, blocked, 6) || hits(box, placed, 18)) continue;
        placed.push(box);
        html += `<svg width="${s.toFixed(1)}" height="${s.toFixed(1)}" viewBox="-10 -10 20 20" style="position:absolute;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;opacity:${(0.55 + r() * 0.4).toFixed(2)}">${flake()}</svg>`;
      }
      el.style.height = `${H}px`;
      el.innerHTML = html;
    },
    () => ref.current?.parentElement,
    christmas
  );

  if (!christmas) return null;
  return (
    <div
      ref={ref}
      data-deco
      data-xm-behind
      data-free-flakes
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden"
    />
  );
};

/**
 * FluentIcon
 *
 * One Fluent Emoji icon (MIT, see src/theme/christmas/fluent.ts) as an inline SVG.
 *
 * @param {FluentName} name - The icon.
 * @param {number} size - Width and height (px).
 * @param {string} className - Extra classes.
 */
export const FluentIcon = ({ name, size, className = "" }: { name: FluentName; size: number; className?: string }) => {
  const tag = svgId(useId());
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      dangerouslySetInnerHTML={{ __html: fluentIcon(name, tag) }}
    />
  );
};

/** Login ground: icon, x (px or share of width when below 1), size, lift. */
const GROUND: [FluentName, number, number, number][] = [
  ["evergreen-tree", 8, 54, 4],
  ["christmas-tree", 44, 84, 6],
  ["evergreen-tree", 116, 40, 8],
  ["wrapped-gift", 74, 28, 14],
  ["wrapped-gift", 100, 22, 16],
  ["snowman", -0.5, 44, 14],
  ["evergreen-tree", -150, 38, 4],
  ["christmas-tree", -116, 70, 0],
  ["evergreen-tree", -52, 58, -2],
  ["wrapped-gift", -74, 24, 12],
];

/**
 * LoginGround
 *
 * The snowy ground for the empty space above the Login button: a soft snow hill that
 * fades out at the bottom, two decorated Christmas trees, five pine trees, three gifts
 * and a small snowman (Fluent Emoji). It fills its box (the empty space between the
 * text and the button) from the bottom, up to 150px high, and never covers them.
 */
export const LoginGround = () => {
  const christmas = useChristmas();
  const { theme } = useTheme();
  const dark = theme === "dark";
  const ref = useRef<HTMLDivElement>(null);
  const tag = svgId(useId());
  const last = useRef("");

  useRemeasure(
    () => {
      const el = ref.current;
      const box = el?.parentElement;
      if (!el || !box) return;
      const W = Math.round(box.getBoundingClientRect().width);
      const H = Math.min(150, Math.round(box.getBoundingClientRect().height) - 8);
      const key = `${W}/${H}/${dark}`;
      if (key === last.current) return;
      last.current = key;
      if (H < 70) {
        el.innerHTML = "";
        return;
      }
      const g = dark ? ["#d3dbe5", "#8f9cad", "#7d8b9d"] : ["#ffffff", "#e6edf4", "#c9d6e2"];
      const y0 = H - 46;
      const hill = `M0 ${H} L0 ${y0 + 18} Q${W * 0.18} ${y0 - 6} ${W * 0.4} ${y0 + 10} Q${W * 0.62} ${y0 + 22} ${W * 0.8} ${y0 + 2} Q${W * 0.92} ${y0 - 8} ${W} ${y0 + 8} L${W} ${H}Z`;
      const hill2 = `M0 ${H} L0 ${y0 + 34} Q${W * 0.3} ${y0 + 20} ${W * 0.55} ${y0 + 32} Q${W * 0.8} ${y0 + 42} ${W} ${y0 + 28} L${W} ${H}Z`;
      const items = GROUND.map(([n, x, s, lift], i) => {
        const px = x < 0 && x > -1 ? W * -x - s / 2 + 4 : x < 0 ? W + x : x;
        return `<svg x="${px.toFixed(1)}" y="${(y0 + 14 - s + lift).toFixed(1)}" width="${s}" height="${s}" viewBox="0 0 32 32">${fluentIcon(n, `${tag}g${i}`)}</svg>`;
      }).join("");
      el.style.height = `${H}px`;
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;bottom:0;overflow:visible">
  <defs><linearGradient id="${tag}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset="1" stop-color="${g[1]}"/></linearGradient>
  <filter id="${tag}s" x="-10%" y="-30%" width="120%" height="160%"><feDropShadow dx="0" dy="-1" stdDeviation="2" flood-color="${dark ? "#000" : "#7f97ad"}" flood-opacity="${dark ? ".5" : ".25"}"/></filter></defs>
  <path d="${hill}" fill="url(#${tag}h)" stroke="${g[2]}" stroke-width=".8" filter="url(#${tag}s)"/>${items}
  <path d="${hill2}" fill="url(#${tag}h)" stroke="${g[2]}" stroke-width=".6" opacity=".95"/></svg>`;
    },
    () => ref.current?.parentElement,
    christmas
  );

  if (!christmas) return null;
  return (
    <div
      ref={ref}
      data-deco
      data-login-ground
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0"
      style={{
        WebkitMaskImage: "linear-gradient(to bottom, #000 78%, transparent)",
        maskImage: "linear-gradient(to bottom, #000 78%, transparent)",
      }}
    />
  );
};
