import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { endAt, get, getDatabase, orderByKey, query, ref, startAt } from "firebase/database";
import type { User } from "firebase/auth";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { app } from "@/firebaseConfig";
import {
  daysInMonth,
  formatDay,
  formatMonth,
  shiftDay,
  shiftMonth,
  todayKey,
} from "@/utils/period";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

interface DatePickerProps {
  /** Whether the picker is shown. */
  open: boolean;
  /** The date selected when the picker opens (YYYY-MM-DD). */
  value: string;
  /** Called with the chosen date when the user presses "Use <date>". */
  onConfirm: (date: string) => void;
  /** Called when the picker is closed without choosing. */
  onClose: () => void;
  /** Show the blue "has expenses" dots and the dashed "nothing logged" outline. */
  showMarks?: boolean;
  /** Tapping a day (or Today / Yesterday) chooses it at once; no "Use <date>" button. */
  instant?: boolean;
}

/**
 * DatePicker
 *
 * "Pick a date" sheet: a month grid with ‹ › for months, Today and Yesterday
 * shortcuts, and a "Use <date>" button (with `instant`, a tap on a day chooses it
 * at once and there is no button). Days with expenses get a small blue dot;
 * past days with none get a dashed outline; future days are dimmed.
 * Phone: bottom sheet. Web: centered card. Reads only the day keys of the shown
 * month (one query per month).
 *
 * @param {DatePickerProps} props
 */
const DatePicker = ({ open, value, onConfirm, onClose, showMarks = true, instant = false }: DatePickerProps) => {
  const { currentUser } = useAuth() as unknown as { currentUser: User | null };
  const [selected, setSelected] = useState(value);
  const [month, setMonth] = useState(value.slice(0, 7));
  const [loggedDays, setLoggedDays] = useState<Set<string> | null>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Reset to the given date each time the picker opens.
  useEffect(() => {
    if (open) {
      setSelected(value);
      setMonth(value.slice(0, 7));
      requestAnimationFrame(() =>
        (instant ? gridRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') : confirmRef.current)?.focus()
      );
    }
  }, [open, value, instant]);

  // Load which days of the shown month have expenses (keys only).
  useEffect(() => {
    if (!open || !showMarks || !currentUser) return;
    let cancelled = false;
    setLoggedDays(null);
    const q = query(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses`),
      orderByKey(),
      startAt(`${month}-01`),
      endAt(`${month}-99`)
    );
    get(q)
      .then((snap) => {
        if (cancelled) return;
        const days = new Set<string>();
        snap.forEach((child) => {
          if (child.key) days.add(child.key);
        });
        setLoggedDays(days);
      })
      .catch((err) => {
        console.error("Failed to load logged days:", err);
        if (!cancelled) setLoggedDays(new Set());
      });
    return () => {
      cancelled = true;
    };
  }, [open, showMarks, currentUser, month]);

  // Escape closes the picker.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);

  if (!open) return null;

  const today = todayKey();
  const [y, m] = month.split("-").map(Number);
  const firstWeekday = new Date(y, m - 1, 1).getDay();
  const count = daysInMonth(y, m);
  const cells: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];

  // Picks a shortcut date and shows its month.
  const pick = (date: string) => {
    if (instant) return onConfirm(date);
    setSelected(date);
    setMonth(date.slice(0, 7));
  };

  // In document.body, so a glass (blurred) panel around it can never trap this fixed layer.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center" role="presentation">
      <button
        type="button"
        aria-label="Close date picker"
        data-dim
        className="absolute inset-0 bg-[#0b0b12]/45"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pick a date"
        className="relative flex w-full flex-col gap-3.5 rounded-t-[30px] bg-card px-[18px] pb-[max(18px,env(safe-area-inset-bottom))] pt-3 text-foreground md:w-[420px] md:rounded-[30px] md:p-6"
      >
        <div className="h-1 w-10 self-center rounded-full bg-[#c9cad6] md:hidden" />
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-2xl font-bold">Pick a date</h2>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => pick(today)}
              className="h-10 rounded-full border-[1.5px] border-foreground px-3.5 text-sm font-semibold"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => pick(shiftDay(today, -1))}
              className="h-10 rounded-full border-[1.5px] border-foreground px-3.5 text-sm font-semibold"
            >
              Yesterday
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setMonth(shiftMonth(month, -1))}
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-panel"
          >
            <ChevronLeft size={20} />
          </button>
          <span className="text-lg font-bold">{formatMonth(month)}</span>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonth(shiftMonth(month, 1))}
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-panel"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div ref={gridRef} className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((w) => (
            <span key={w} className="text-xs font-semibold text-muted-foreground">
              {w}
            </span>
          ))}
          {cells.map((date, i) => {
            if (!date) return <span key={`blank-${i}`} />;
            const isSelected = date === selected;
            const isToday = date === today;
            const isFuture = date > today;
            const hasExpenses = loggedDays?.has(date) ?? false;
            const missing = showMarks && loggedDays !== null && !hasExpenses && date < today;
            let ring = "";
            if (!isSelected && isToday) ring = "border-[1.5px] border-foreground";
            else if (!isSelected && missing) ring = "border-[1.5px] border-dashed border-warn";
            return (
              <button
                key={date}
                type="button"
                onClick={() => (instant ? onConfirm(date) : setSelected(date))}
                aria-label={`${formatDay(date, "full")}${hasExpenses ? ", has expenses" : missing ? ", nothing logged" : ""}`}
                aria-pressed={isSelected}
                className={`flex h-[46px] flex-col items-center justify-center gap-[3px] rounded-[14px] p-0 text-base font-semibold ${ring} ${
                  isSelected
                    ? "bg-blue text-white"
                    : isFuture
                    ? "text-dimmed"
                    : "text-foreground hover:bg-panel"
                }`}
              >
                {Number(date.slice(8))}
                <span
                  className={`h-[5px] w-[5px] rounded-full ${
                    showMarks && hasExpenses ? (isSelected ? "bg-white" : "bg-blue") : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {showMarks && (
          <div className="flex gap-3.5 text-[13px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-blue" />
              Has expenses
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded border-[1.5px] border-dashed border-warn" />
              Nothing logged
            </span>
          </div>
        )}

        {!instant && (
          <button
            ref={confirmRef}
            type="button"
            onClick={() => onConfirm(selected)}
            className="h-[58px] rounded-[20px] bg-blue text-lg font-bold text-white"
          >
            Use {formatDay(selected, "medium")}
          </button>
        )}
      </div>
    </div>,
    document.body
  );
};

export default DatePicker;
