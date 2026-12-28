import { useId, useRef } from "react";

import { useForest } from "@/context/AppearanceContext";
import { firSpray } from "@/theme/forest/fir";
import { useRemeasure } from "./Christmas";
import { contentBoxes, hits, type Box } from "./measure";

/*
 * Forest decorations (TASK-033, glass style). They render nothing unless the Forest theme
 * is shown, never take taps, are hidden from screen readers, and measure the card so they
 * never cover text, numbers, icons, buttons or fields. Artwork: src/theme/forest/fir.ts.
 */

/** A card corner: top-left, top-right, bottom-left, bottom-right. */
export type Corner = "tl" | "tr" | "bl" | "br";

/** One spray: which corner, its largest size (px) and whether it has a pine cone. */
export type SprayPlan = [corner: Corner, size: number, cone?: boolean];

/**
 * autoPlan
 *
 * The sprays for a card of a given size, as in the approved mockups: big cards get three
 * (top-right with a cone, bottom-right, bottom-left), smaller cards two, and very small
 * cards none.
 *
 * @param {number} w - Card width (px).
 * @param {number} h - Card height (px).
 * @returns {SprayPlan[]} The sprays to try.
 */
function autoPlan(w: number, h: number): SprayPlan[] {
  if (h < 90 || w < 150) return [];
  if (w > 280 && h > 200) return [["tr", 120, true], ["br", 100], ["bl", 90]];
  return [["br", 70], ["tr", 64]];
}

/**
 * seedOf
 *
 * Turns a React id into a number, so each card gets its own (stable) sprays.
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
 * FirSprays
 *
 * Fir branches with pine cones in the corners of a glass card (Forest theme only). Put
 * it as the first child of a card that has the `xm-host` class (positioned in Forest).
 * Each spray runs off the card edge; it shrinks until it clears every word, number,
 * icon and control, and is left out when it cannot. Dimmed in dark mode by CSS.
 *
 * @param {SprayPlan[]} plan - Corners and sizes; left out, chosen from the card's size.
 * @param {number} seed - Changes the shapes (default: one per card).
 * @param {"div" | "li"} as - Use "li" inside a list card (put it last there).
 */
export const FirSprays = ({ plan, seed, as = "div" }: { plan?: SprayPlan[]; seed?: number; as?: "div" | "li" }) => {
  const forest = useForest();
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
      const obstacles = contentBoxes(card);
      const sprays = plan ?? autoPlan(W, H);
      const key = `${W}/${H}/${obstacles.map((b) => `${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}`).join(";")}`;
      if (key === last.current) return;
      last.current = key;

      const base = seed ?? autoSeed;
      const out: string[] = [];
      sprays.forEach(([corner, size, cone], i) => {
        const flipX = corner[1] === "r";
        const flipY = corner[0] === "t";
        for (let sz = size; sz >= size * 0.45; sz *= 0.9) {
          const s = Math.round(sz);
          const off = -s * 0.2;
          const { svg, box } = firSpray(base + i * 31, s, !!cone);
          // The box the strokes cover, on the card, after the flip for this corner.
          const x0 = flipX ? W - off - s : off;
          const y0 = flipY ? off : H - off - s;
          const l = flipX ? x0 + (s - box.right) : x0 + box.left;
          const r = flipX ? x0 + (s - box.left) : x0 + box.right;
          const t = flipY ? y0 + (s - box.bottom) : y0 + box.top;
          const b = flipY ? y0 + (s - box.top) : y0 + box.bottom;
          const visible: Box = { left: Math.max(0, l), top: Math.max(0, t), right: Math.min(W, r), bottom: Math.min(H, b) };
          if (visible.right <= visible.left || visible.bottom <= visible.top) break;
          if (hits(visible, obstacles, 3)) continue;
          out.push(
            `<div style="position:absolute;${flipY ? "top" : "bottom"}:${off}px;${flipX ? "right" : "left"}:${off}px;width:${s}px;height:${s}px;transform:scale(${flipX ? -1 : 1},${flipY ? -1 : 1})">${svg}</div>`
          );
          break;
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
      style={{ filter: "var(--fo-branch-filter)" }}
    />
  );
};
