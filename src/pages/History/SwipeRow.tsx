import { useEffect, useRef, useState } from "react";
import { CircleMinus, CirclePlus, Trash2 } from "lucide-react";

interface SwipeRowProps {
  children: React.ReactNode;
  /** Whether the expense is currently left out of totals. */
  off: boolean;
  onTap: () => void;
  onToggle: () => void;
  onDelete: () => void;
  /** Name, for the hidden buttons' labels. */
  name: string;
  /** Slide open for a moment by itself, to show that rows can be swiped. */
  peek?: boolean;
  /** Called once the peek has finished (or was stopped by a touch). */
  onPeekEnd?: () => void;
  /** Called when the user swipes the row themselves. */
  onSwiped?: () => void;
}

const OPEN_X = -168; // two 76px buttons, the gap and a little room

/**
 * SwipeRow
 *
 * Phone list row: tap to edit; swipe left to show "Don't count" (or "Count") and "Delete"
 * buttons behind the row. Swiping right (or tapping the row) closes it again.
 * With `peek`, the row slides open by itself for a moment and closes again, so a
 * new user sees the buttons; a touch during the peek stops it and works as usual.
 * While the row is moved (dragged, peeking or left open) the whole row strip gets a
 * light tint (`bg-highlight`, with rounded corners and a faint ring), so it is clear
 * which row is sliding; it fades back to the normal card colour once it closes.
 *
 * @param {SwipeRowProps} props
 */
const SwipeRow = ({ children, off, onTap, onToggle, onDelete, name, peek, onPeekEnd, onSwiped }: SwipeRowProps) => {
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const start = useRef<{ x: number; y: number; base: number; moved: boolean; locked: "h" | "v" | null } | null>(null);
  const peekTimers = useRef<number[]>([]);
  const peekEndRef = useRef(onPeekEnd);
  peekEndRef.current = onPeekEnd;

  const stopPeek = () => {
    if (peekTimers.current.length === 0) return;
    peekTimers.current.forEach((t) => window.clearTimeout(t));
    peekTimers.current = [];
    setPeeking(false);
    setX(0);
    peekEndRef.current?.();
  };

  // Peek: wait a moment, slide open slowly, hold, slide closed.
  useEffect(() => {
    if (!peek) return;
    const at = (ms: number, fn: () => void) => peekTimers.current.push(window.setTimeout(fn, ms));
    at(700, () => {
      setPeeking(true);
      setX(OPEN_X);
    });
    at(2100, () => setX(0));
    at(2700, () => {
      peekTimers.current = [];
      setPeeking(false);
      peekEndRef.current?.();
    });
    return () => {
      peekTimers.current.forEach((t) => window.clearTimeout(t));
      peekTimers.current = [];
    };
  }, [peek]);

  const onPointerDown = (e: React.PointerEvent) => {
    const wasPeeking = peekTimers.current.length > 0;
    stopPeek();
    start.current = { x: e.clientX, y: e.clientY, base: wasPeeking ? 0 : x, moved: false, locked: null };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.locked && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      s.locked = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
      if (s.locked === "h") {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setDragging(true);
      }
    }
    if (s.locked === "h") {
      s.moved = true;
      setX(Math.max(OPEN_X - 30, Math.min(0, s.base + dx)));
    }
  };

  const onPointerUp = () => {
    const s = start.current;
    start.current = null;
    setDragging(false);
    if (!s) return;
    if (s.moved) {
      setX((cur) => (cur < OPEN_X / 2 ? OPEN_X : 0));
      onSwiped?.();
      return;
    }
    if (s.locked === "v") return;
    if (x !== 0 && s.base !== 0) setX(0);
    else onTap();
  };

  const close = () => setX(0);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl transition-colors duration-200 ${
        x !== 0
          ? "bg-highlight/60 after:pointer-events-none after:absolute after:inset-0 after:rounded-2xl after:ring-1 after:ring-link/25 after:ring-inset"
          : ""
      }`}
    >
      <div data-swipe-actions className="absolute inset-y-0 right-0 flex items-center gap-2 pr-0.5" aria-hidden={x === 0}>
        <button
          type="button"
          tabIndex={x === 0 ? -1 : 0}
          aria-label={off ? `Count ${name} in totals` : `Don't count ${name} in totals`}
          onClick={() => {
            close();
            onToggle();
          }}
          className="flex h-[52px] w-[76px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-highlight text-xs font-bold text-link"
        >
          {off ? <CirclePlus size={18} /> : <CircleMinus size={18} />}
          {off ? "Count" : "Don't count"}
        </button>
        <button
          type="button"
          tabIndex={x === 0 ? -1 : 0}
          aria-label={`Delete ${name}`}
          onClick={() => {
            close();
            onDelete();
          }}
          className="flex h-[52px] w-[76px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-warn text-xs font-bold text-white dark:text-[#0b0b12]"
        >
          <Trash2 size={18} />
          Delete
        </button>
      </div>
      <div
        role="button"
        tabIndex={0}
        data-swipe-cover
        aria-label={`Edit ${name}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onTap();
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`relative select-none ${
          x !== 0 ? "bg-highlight" : "bg-card"
        } ${
          dragging
            ? "transition-[background-color] duration-200"
            : peeking
              ? "transition-[transform,background-color] duration-500 ease-out"
              : "transition-[transform,background-color] duration-200"
        }`}
        style={{ transform: `translateX(${x}px)`, touchAction: "pan-y" }}
      >
        {children}
      </div>
    </div>
  );
};

export default SwipeRow;
