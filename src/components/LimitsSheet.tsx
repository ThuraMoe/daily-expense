import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { useLimits } from "@/context/LimitsContext";
import { CURRENCIES } from "@/utils/money";

interface LimitsSheetProps {
  open: boolean;
  onClose: () => void;
}

type Drafts = Record<string, { day: string; month: string }>;

/**
 * LimitsSheet
 *
 * The "Spending limits" window from Me: a "Show on Home" switch and, for each
 * currency, an optional daily and monthly limit. An empty box means no limit.
 * Each box saves when it loses focus (or on Enter, or when the window closes);
 * turning the switch off only hides the limits and keeps the numbers.
 * Bottom sheet on phone, centred window on PC.
 *
 * @param {LimitsSheetProps} props
 */
const LimitsSheet = ({ open, onClose }: LimitsSheetProps) => {
  const { limits, setLimit, setShow } = useLimits();
  const [drafts, setDrafts] = useState<Drafts>({});
  const draftsRef = useRef<Drafts>({});

  // Fill the boxes from the saved limits each time the window opens.
  useEffect(() => {
    if (!open) return;
    const next: Drafts = {};
    for (const c of CURRENCIES) {
      const l = limits.byCurrency[c] ?? {};
      next[c] = { day: l.day ? String(l.day) : "", month: l.month ? String(l.month) : "" };
    }
    setDrafts(next);
    draftsRef.current = next;
    // Only when it opens: later saves must not overwrite what is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /**
   * save
   *
   * Saves one box if its number changed (empty or 0 clears the limit).
   */
  const save = (c: string, kind: "day" | "month") => {
    const text = (draftsRef.current[c]?.[kind] ?? "").replace(/,/g, "");
    const value = text === "" ? null : Number(text);
    if (value !== null && !Number.isFinite(value)) return;
    const saved = limits.byCurrency[c]?.[kind] ?? null;
    const clean = value !== null && value > 0 ? value : null;
    if (clean !== saved) setLimit(c, kind, clean);
  };

  const close = () => {
    for (const c of CURRENCIES) {
      save(c, "day");
      save(c, "month");
    }
    onClose();
  };

  // Escape closes (and saves).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!open) return null;

  const box = (c: string, kind: "day" | "month") => (
    <input
      aria-label={`${kind === "day" ? "Daily" : "Monthly"} limit in ${c}`}
      inputMode="decimal"
      autoComplete="off"
      placeholder="No limit"
      value={drafts[c]?.[kind] ?? ""}
      onChange={(e) => {
        const v = e.target.value.replace(/[^0-9.,]/g, "");
        const next = { ...drafts, [c]: { ...drafts[c], [kind]: v } };
        setDrafts(next);
        draftsRef.current = next;
      }}
      onBlur={() => save(c, kind)}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      className="h-12 w-full min-w-0 rounded-[14px] bg-panel px-3 text-right text-base font-bold outline-none placeholder:font-medium placeholder:text-dimmed focus:ring-2 focus:ring-blue"
    />
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-[#0b0b12]/45" onClick={close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Spending limits"
        className="relative flex max-h-[90dvh] w-full flex-col gap-4 overflow-y-auto rounded-t-[30px] bg-card p-6 pb-[max(24px,env(safe-area-inset-bottom))] md:w-[460px] md:rounded-[30px]"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold">Spending limits</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-sm text-muted-foreground">
          See how your spending compares with a number you choose. Nothing is blocked.
        </p>

        <div className="flex items-center gap-3 rounded-[18px] bg-panel px-4 py-3">
          <span className="flex flex-1 flex-col">
            <span className="text-base font-semibold">Show on Home</span>
            <span className="text-[13px] text-muted-foreground">Off hides them; your numbers stay saved.</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={limits.show}
            aria-label="Show on Home"
            onClick={() => setShow(!limits.show)}
            className={`relative h-8 w-[52px] flex-none rounded-full transition-colors ${limits.show ? "bg-blue" : "bg-[#c9cad6] dark:bg-[#3a3a4a]"}`}
          >
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${limits.show ? "left-[24px]" : "left-1"}`} />
          </button>
        </div>

        <div className="grid grid-cols-[44px_1fr_1fr] items-center gap-x-2.5 gap-y-2.5">
          <span />
          <span className="pr-1 text-right text-[13px] font-bold text-muted-foreground">A day</span>
          <span className="pr-1 text-right text-[13px] font-bold text-muted-foreground">A month</span>
          {CURRENCIES.map((c) => (
            <div key={c} className="contents">
              <span className="text-lg font-bold">{c}</span>
              {box(c, "day")}
              {box(c, "month")}
            </div>
          ))}
        </div>

        <p className="text-[13px] text-muted-foreground">
          Leave a box empty for no limit. Expenses left out of totals do not count.
        </p>
      </div>
    </div>
  );
};

export default LimitsSheet;
