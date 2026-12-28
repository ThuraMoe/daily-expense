import {
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react";

/** How far (px) a finger must travel sideways to count as a swipe. */
const SWIPE_DISTANCE = 40;
/** How far (px) the new label starts from when it slides in. */
const SLIDE_IN = 36;

/**
 * useSwipe
 *
 * Left/right swipe on a small control (the month buttons on Home and History),
 * for touch only: mouse and pen do nothing, so PC is unchanged.
 * - While the finger moves sideways, the content follows it.
 * - On release past 40px, `onSwipe(1)` for a swipe to the left (next) or
 *   `onSwipe(-1)` for a swipe to the right (previous). The new content then
 *   slides in from the side it came from, with a short vibration where the
 *   phone allows it (Android; iPhone browsers do not).
 * - A short move is still a tap; the click after a real swipe is swallowed, so a
 *   swipe never opens the picker.
 * - Up/down moves are left to the page, so it still scrolls.
 *
 * @param {(dir: 1 | -1) => void} onSwipe - Called with 1 (next) or -1 (previous).
 * @returns Handlers for the element that is swiped, a style for the content that moves, and the
 *   raw offset and animating flag for callers that move something else (the phone Add button).
 */
export function useSwipe(onSwipe: (dir: 1 | -1) => void) {
  const [x, setX] = useState(0);
  const [animate, setAnimate] = useState(false);
  const drag = useRef<{ x: number; y: number; lock?: "h" | "v" } | null>(null);
  const swiped = useRef(false);

  const onPointerDown = (e: PointerEvent) => {
    // Any new press starts fresh (a swipe's leftover flag must not eat this click).
    swiped.current = false;
    if (e.pointerType !== "touch") return;
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      d.lock = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
      // Keep getting moves even when the finger leaves the button.
      if (d.lock === "h")
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    }
    if (d.lock === "h") {
      setAnimate(false);
      setX(dx * 0.6);
    }
  };
  const onPointerEnd = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.lock !== "h") return;
    swiped.current = true;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) < SWIPE_DISTANCE) {
      // Not far enough: spring back.
      setAnimate(true);
      setX(0);
      return;
    }
    const dir: 1 | -1 = dx < 0 ? 1 : -1;
    onSwipe(dir);
    if (typeof navigator !== "undefined" && "vibrate" in navigator)
      navigator.vibrate?.(8);
    // New content starts on the side it comes from, then slides to the middle.
    setAnimate(false);
    setX(dir * SLIDE_IN);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setAnimate(true);
        setX(0);
      }),
    );
  };
  // The browser took the touch over (or the phone cancelled it): spring back, change nothing.
  const onPointerCancel = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.lock === "h") swiped.current = true;
    setAnimate(true);
    setX(0);
  };
  // The browser still sends a click after a swipe; drop it so the picker stays shut.
  const onClickCapture = (e: MouseEvent) => {
    if (swiped.current) {
      e.preventDefault();
      e.stopPropagation();
      swiped.current = false;
    }
  };

  const contentStyle: CSSProperties = {
    transform: x ? `translateX(${x}px)` : undefined,
    opacity: x ? Math.max(0.35, 1 - Math.abs(x) / 90) : undefined,
    transition: animate
      ? "transform 220ms ease-out, opacity 220ms ease-out"
      : "none",
  };

  return {
    /** Spread on the element the finger swipes. */
    bind: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel,
      onClickCapture,
    },
    /** Style for the content that follows the finger and slides in. */
    contentStyle,
    /** How far (px) the content is pulled sideways now, for callers that draw their own move. */
    offset: x,
    /** True while the content springs or slides back to the middle. */
    animating: animate,
  };
}
