import { useRef, useState } from "react";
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
}

const OPEN_X = -168; // two 76px buttons, the gap and a little room

/**
 * SwipeRow
 *
 * Phone list row: tap to edit; swipe left to show "Don't count" (or "Count") and "Delete"
 * buttons behind the row. Swiping right (or tapping the row) closes it again.
 *
 * @param {SwipeRowProps} props
 */
const SwipeRow = ({ children, off, onTap, onToggle, onDelete, name }: SwipeRowProps) => {
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; base: number; moved: boolean; locked: "h" | "v" | null } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY, base: x, moved: false, locked: null };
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
      return;
    }
    if (s.locked === "v") return;
    if (x !== 0) setX(0);
    else onTap();
  };

  const close = () => setX(0);

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-y-0 right-0 flex items-center gap-2 pr-0.5" aria-hidden={x === 0}>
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
        className={`relative select-none bg-card ${dragging ? "" : "transition-transform duration-200"}`}
        style={{ transform: `translateX(${x}px)`, touchAction: "pan-y" }}
      >
        {children}
      </div>
    </div>
  );
};

export default SwipeRow;
