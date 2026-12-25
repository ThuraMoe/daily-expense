/**
 * Measuring helpers for theme decorations: they find where text, icons, buttons and
 * fields are, so decoration only goes into free space and never covers them.
 * Decoration elements carry `data-deco` and are left out of every measurement.
 */

/** A box relative to a host element. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * textRect
 *
 * The box of an element's text itself (not of its whole element), so a wide
 * flex-1 label only counts as wide as its words.
 *
 * @param {Element} el - An element with text.
 * @returns {DOMRect} The text's box.
 */
function textRect(el: Element): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect();
}

/**
 * contentBoxes
 *
 * Boxes of everything in a host that decoration must not cover: text (each piece of
 * text by its own size), icons, pictures, buttons and fields. Optionally also every
 * element with its own background (cards, chips).
 *
 * @param {HTMLElement} host - The element to look inside.
 * @param {boolean} withBackgrounds - Also count elements that have a background color.
 * @returns {Box[]} Boxes relative to the host's top-left corner.
 */
export function contentBoxes(host: HTMLElement, withBackgrounds = false): Box[] {
  const hr = host.getBoundingClientRect();
  const out: Box[] = [];
  const add = (r: DOMRect) => {
    if (r.width < 1 || r.height < 1) return;
    out.push({ left: r.left - hr.left, top: r.top - hr.top, right: r.right - hr.left, bottom: r.bottom - hr.top });
  };
  // The host itself too: a heading or label can hold its text directly.
  for (const el of [host, ...Array.from(host.querySelectorAll<HTMLElement>("*"))]) {
    if (el.closest("[data-deco]")) continue;
    const tag = el.tagName;
    if (el !== host && (tag === "svg" || tag === "IMG" || tag === "BUTTON" || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT")) {
      add(el.getBoundingClientRect());
      continue;
    }
    if (el.closest("svg")) continue;
    // A piece of text directly in this element.
    if (Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())) add(textRect(el));
    if (withBackgrounds && el !== host) {
      const bg = getComputedStyle(el).backgroundColor;
      if (bg && bg !== "transparent" && !/rgba\(.*,\s*0\)$/.test(bg)) add(el.getBoundingClientRect());
    }
  }
  return out;
}

/**
 * largestGap
 *
 * Finds the widest free space between pieces of content along a row (between the
 * first and the last piece, never at the ends).
 *
 * @param {Box[]} boxes - Content boxes (relative to the row).
 * @param {number} top - Top of the band to look at.
 * @param {number} bottom - Bottom of the band.
 * @returns {{ a: number, b: number } | null} Left and right edges of the gap, or null.
 */
export function largestGap(boxes: Box[], top: number, bottom: number): { a: number; b: number } | null {
  const spans = boxes
    .filter((b) => b.bottom > top && b.top < bottom)
    .map((b) => [b.left, b.right] as [number, number])
    .sort((x, y) => x[0] - y[0]);
  if (spans.length < 2) return null;
  const merged: [number, number][] = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
    else merged.push([s[0], s[1]]);
  }
  let best: { a: number; b: number } | null = null;
  for (let i = 1; i < merged.length; i++) {
    const a = merged[i - 1][1];
    const b = merged[i][0];
    if (!best || b - a > best.b - best.a) best = { a, b };
  }
  return best;
}

/**
 * hits
 *
 * Whether a box (with a margin) touches any of the given boxes.
 *
 * @param {Box} box - The box to test.
 * @param {Box[]} boxes - Boxes to keep clear of.
 * @param {number} margin - Space to keep around them (px).
 * @returns {boolean} True when they touch.
 */
export function hits(box: Box, boxes: Box[], margin: number): boolean {
  return boxes.some(
    (b) =>
      !(box.right + margin < b.left || box.left - margin > b.right || box.bottom + margin < b.top || box.top - margin > b.bottom)
  );
}

/**
 * svgId
 *
 * Makes a React id safe to use inside SVG `url(#…)` references.
 *
 * @param {string} id - An id from React's useId.
 * @returns {string} Letters, digits and dashes only.
 */
export function svgId(id: string): string {
  return "x" + id.replace(/[^a-zA-Z0-9_-]/g, "");
}
