import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { useLimits, type LimitKind } from "@/context/LimitsContext";
import { useSwipe } from "@/hooks/useSwipe";
import { useCurrencies } from "@/context/CurrencyContext";
import { currencyName, currencySymbol, formatMoney } from "@/utils/money";
import { formatMonth, shiftMonth, todayKey } from "@/utils/period";
import { FreeFlakes, PanelScene, SnowCap } from "@/components/theme/Christmas";

interface LimitsSheetProps {
  open: boolean;
  /** Month to show first (YYYY-MM); defaults to this month. */
  initialMonth?: string;
  onClose: () => void;
}

type Drafts = Record<string, Record<LimitKind, string>>;

/**
 * LimitsSheet
 *
 * The "Spending limits" window (from Me, or "Change" on Home): a "Show on Home"
 * switch, a ‹ month › row (swipe it on phone) and, for each currency, that month's
 * daily and monthly limit.
 * - A box with a number is that month's own limit; 0 means no limit from then.
 * - An empty box follows the month before: its grey text shows the limit carried
 *   in (a line under the boxes says from which month) or "No limit".
 * - This month or a later one: the number counts from that month on, until a later
 *   month has its own. A finished month: it counts for that month only.
 * Each box saves when it loses focus, on Enter, on a month change or on close.
 * Bottom sheet on phone, centred window on PC.
 *
 * @param {LimitsSheetProps} props
 */
const LimitsSheet = ({ open, initialMonth, onClose }: LimitsSheetProps) => {
  const { show, resolve, setLimit, setShow } = useLimits();
  const { currencies } = useCurrencies();
  const thisMonth = todayKey().slice(0, 7);
  const [month, setMonth] = useState(initialMonth ?? thisMonth);
  const [drafts, setDrafts] = useState<Drafts>({});
  const draftsRef = useRef<Drafts>({});
  const monthRef = useRef(month);

  /** The month's own values, as box text ("" when the month has none). */
  const ownDrafts = (m: string): Drafts => {
    const next: Drafts = {};
    for (const c of currencies) {
      const own = (kind: LimitKind) => {
        const r = resolve(c, kind, m);
        return r.own ? String(r.value ?? 0) : "";
      };
      next[c] = { day: own("day"), month: own("month") };
    }
    return next;
  };

  const load = (m: string) => {
    const next = ownDrafts(m);
    setDrafts(next);
    draftsRef.current = next;
    monthRef.current = m;
    setMonth(m);
  };

  // Start on the asked month each time the window opens.
  useEffect(() => {
    if (open) load(initialMonth ?? thisMonth);
    // Only when it opens: later saves must not overwrite what is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /**
   * save
   *
   * Saves one box of the month on screen if it changed: empty clears the month's
   * own value, a number (0 = no limit) becomes its own value.
   */
  const save = (c: string, kind: LimitKind) => {
    const m = monthRef.current;
    const text = (draftsRef.current[c]?.[kind] ?? "").replace(/,/g, "").trim();
    const value = text === "" ? null : Number(text);
    if (value !== null && !Number.isFinite(value)) return;
    const r = resolve(c, kind, m);
    const saved = r.own ? r.value ?? 0 : null;
    if (value !== saved) setLimit(c, kind, m, value);
  };

  const saveAll = () => {
    for (const c of currencies) {
      save(c, "day");
      save(c, "month");
    }
  };

  const goMonth = (dir: number) => {
    saveAll();
    load(shiftMonth(monthRef.current, dir));
  };
  const swipe = useSwipe((dir) => goMonth(dir));

  const close = () => {
    saveAll();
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

  const finished = month < thisMonth;
  // Months the grey (carried) amounts come from, for the note under the boxes.
  const carriedFrom = [
    ...new Set(
      currencies.flatMap((c) =>
        (["day", "month"] as const).flatMap((k) => {
          const r = resolve(c, k, month);
          return !r.own && r.value && r.from && !(drafts[c]?.[k] ?? "") ? [formatMonth(r.from, "short")] : [];
        })
      )
    ),
  ];
  const shortMonth = formatMonth(month, "short");

  const box = (c: string, kind: LimitKind) => {
    // What an empty box follows: the limit carried in from an earlier month.
    const carried = resolve(c, kind, month);
    const inherited = carried.own ? null : carried;
    // Grey amount only (the line under the boxes says which month it comes from).
    const placeholder = inherited && inherited.value ? formatMoney(inherited.value, c).replace(/\.00$/, "") : "No limit";
    return (
      <input
        aria-label={`${kind === "day" ? "Daily" : "Monthly"} limit in ${currencySymbol(c)} for ${formatMonth(month)}`}
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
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
        className="h-12 w-full min-w-0 rounded-[14px] bg-panel px-3 text-right text-base font-bold outline-none placeholder:text-[13px] placeholder:font-medium placeholder:text-dimmed focus:ring-2 focus:ring-blue"
      />
    );
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center">
      <button type="button" data-dim aria-label="Close" className="absolute inset-0 bg-[#0b0b12]/45" onClick={close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Spending limits"
        data-xm-sheet
        className="relative flex max-h-[90dvh] w-full flex-col gap-4 overflow-y-auto rounded-t-[30px] bg-card p-6 pb-[max(24px,env(safe-area-inset-bottom))] md:w-[460px] md:rounded-[30px]"
      >
        <PanelScene />
        <FreeFlakes count={16} seed={5} />
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold text-title">Spending limits</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            data-xm-solid
            data-frost
                className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <div className="xm-host flex items-center gap-3 rounded-[18px] bg-panel px-4 py-3">
          <SnowCap seed={17} />
          <span className="flex flex-1 flex-col">
            <span className="text-base font-semibold">Show on Home</span>
            <span className="text-[13px] text-muted-foreground">Off hides them; your numbers stay saved.</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={show}
            aria-label="Show on Home"
            onClick={() => setShow(!show)}
            className={`relative h-8 w-[52px] flex-none rounded-full transition-colors ${show ? "bg-blue" : "bg-[#c9cad6] dark:bg-[#3a3a4a]"}`}
          >
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${show ? "left-[24px]" : "left-1"}`} />
          </button>
        </div>

        {/* Month row: arrows, or swipe on phone */}
        <div
          {...swipe.bind}
          className="flex h-[52px] touch-pan-y select-none items-center justify-between overflow-hidden rounded-[18px] bg-panel px-1"
        >
          <button type="button" aria-label="Month before" onClick={() => goMonth(-1)} className="flex h-11 w-11 items-center justify-center">
            <ChevronLeft size={22} />
          </button>
          <span style={swipe.contentStyle} className="text-base font-bold" aria-live="polite">
            {formatMonth(month)}
          </span>
          <button type="button" aria-label="Month after" onClick={() => goMonth(1)} className="flex h-11 w-11 items-center justify-center">
            <ChevronRight size={22} />
          </button>
        </div>

        <div className="grid grid-cols-[minmax(32px,auto)_1fr_1fr] items-center gap-x-2.5 gap-y-2.5">
          <span />
          <span className="pr-1 text-right text-[13px] font-bold text-muted-foreground">A day</span>
          <span className="pr-1 text-right text-[13px] font-bold text-muted-foreground">A month</span>
          {currencies.map((c) => (
            <div key={c} className="contents">
              <span className="truncate text-lg font-bold" title={currencyName(c)}>
                {currencySymbol(c)}
              </span>
              {box(c, "day")}
              {box(c, "month")}
            </div>
          ))}
        </div>

        {carriedFrom.length > 0 && (
          <p className="-mt-1 text-[13px] text-muted-foreground">Grey amounts carry on from {carriedFrom.join(" and ")}.</p>
        )}
        <p className="text-[13px] font-semibold text-foreground">
          {finished
            ? `${shortMonth} has finished: a number here counts for ${shortMonth} only.`
            : `A number here counts from ${shortMonth} on, until a later month has its own.`}
        </p>
        <p className="-mt-2 text-[13px] text-muted-foreground">
          Empty = follow the month before. 0 = no limit. Nothing is blocked; expenses marked "Not counted" are not included.
        </p>
      </div>
    </div>
  );
};

export default LimitsSheet;
