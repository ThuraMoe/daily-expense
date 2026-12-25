import { useEffect, useMemo, useState } from "react";
import { endAt, getDatabase, onValue, orderByKey, query, ref, startAt } from "firebase/database";
import type { User } from "firebase/auth";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import type { ExpenseRecord } from "@/context/PanelContext";
import { app } from "@/firebaseConfig";
import { useSwipe } from "@/hooks/useSwipe";
import { currencyCode, currencyName, currencySymbol, orderedCurrencies } from "@/utils/money";
import { formatMonth, formatMonthRange, shiftMonth, todayKey } from "@/utils/period";

type RawDay = Record<string, Omit<ExpenseRecord, "id" | "date">>;

const MONTH = /^\d{4}-\d{2}$/;

/**
 * useSpendingParams
 *
 * Reads the period and currency of a spending page from the URL ("from", "to"
 * as YYYY-MM, "cur" as a currency code; this month and no currency when
 * missing), and gives a setter that changes them in place (no new history
 * entry, so Back still goes to the page before).
 *
 * @returns The months, the asked currency and setters.
 */
export function useSpendingParams() {
  const [params, setParams] = useSearchParams();
  const thisMonth = todayKey().slice(0, 7);
  let from = params.get("from") ?? "";
  let to = params.get("to") ?? "";
  if (!MONTH.test(from)) from = MONTH.test(to) ? to : thisMonth;
  if (!MONTH.test(to) || to < from) to = from;
  const cur = params.get("cur") ? currencyCode(params.get("cur")) : "";

  /** Replaces some query values and keeps the others. */
  const change = (values: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(values)) next.set(k, v);
    setParams(next, { replace: true });
  };
  return {
    from,
    to,
    cur,
    params,
    change,
    /** Moves the period: one month, or out of a range to the month next to it. */
    shift: (dir: 1 | -1) => {
      const m = dir < 0 ? shiftMonth(from, -1) : shiftMonth(to, 1);
      change({ from: m, to: m });
    },
  };
}

/**
 * useCategoryExpenses
 *
 * Every expense of one category in a run of months, read live from
 * /daily-expenses (orderByKey, from-01..to-99), so edits show at once.
 *
 * @param {string} category - Category name.
 * @param {string} from - First month, YYYY-MM.
 * @param {string} to - Last month, YYYY-MM.
 * @returns The expenses (newest first), and the loading and error state.
 */
export function useCategoryExpenses(category: string, from: string, to: string) {
  const { currentUser } = useAuth() as unknown as { currentUser: User | null };
  const [items, setItems] = useState<ExpenseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    const q = query(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses`),
      orderByKey(),
      startAt(`${from}-01`),
      endAt(`${to}-99`)
    );
    return onValue(
      q,
      (snap) => {
        const data = snap.val() as Record<string, RawDay> | null;
        const out: ExpenseRecord[] = [];
        for (const [date, group] of Object.entries(data ?? {}))
          for (const [id, rec] of Object.entries(group ?? {}))
            if ((rec.category || "Others") === category) out.push({ id, date, ...rec });
        out.sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1));
        setItems(out);
        setLoading(false);
      },
      (err) => {
        console.error("Spending page expenses failed:", err);
        setError("Failed to load data. Please try again.");
        setLoading(false);
      }
    );
  }, [currentUser, category, from, to]);

  return { items, loading, error };
}

/**
 * pickCurrency
 *
 * The currencies that have expenses in a list (in the user's order) and the one
 * to show: the asked one when it is there, else the first.
 *
 * @param {ExpenseRecord[]} items - Expenses.
 * @param {string} asked - Currency code from the URL ("" for none).
 * @returns {{ list: string[]; chosen: string }} The currencies and the chosen one.
 */
export function pickCurrency(items: ExpenseRecord[], asked: string): { list: string[]; chosen: string } {
  const seen: Record<string, number> = {};
  for (const e of items) seen[currencyCode(e.currency)] = 1;
  const list = orderedCurrencies(seen).filter((c) => seen[c]);
  return { list, chosen: list.includes(asked) ? asked : list[0] ?? asked };
}

/**
 * useGroupByDate
 *
 * Groups expenses (already newest first) under their date.
 *
 * @param {ExpenseRecord[]} items - Expenses, newest first.
 * @returns {{ date: string; items: ExpenseRecord[] }[]} One group per date.
 */
export function useGroupByDate(items: ExpenseRecord[]) {
  return useMemo(() => {
    const groups: { date: string; items: ExpenseRecord[] }[] = [];
    for (const e of items) {
      const last = groups[groups.length - 1];
      if (last && last.date === e.date) last.items.push(e);
      else groups.push({ date: e.date, items: [e] });
    }
    return groups;
  }, [items]);
}

/**
 * periodText
 *
 * The period as words for messages: "November" for a month of this year,
 * "November 2025" for another year, "Oct – Dec 2026" for a range.
 *
 * @param {string} from - First month, YYYY-MM.
 * @param {string} to - Last month, YYYY-MM.
 * @returns {string} The text.
 */
export function periodText(from: string, to: string): string {
  if (from !== to) return formatMonthRange(from, to);
  return from.slice(0, 4) === todayKey().slice(0, 4) ? formatMonth(from, "name") : formatMonth(from);
}

/**
 * BackButton
 *
 * Round ‹ button that goes back to the page before, or Home when the page was
 * opened directly (no page before it in this tab).
 */
export const BackButton = () => {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => (location.key !== "default" ? navigate(-1) : navigate("/"))}
      className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-card text-foreground transition-colors hover:bg-card/70 md:h-[56px] md:w-[56px] md:rounded-[20px]"
    >
      <ChevronLeft size={24} strokeWidth={2} />
    </button>
  );
};

/**
 * PeriodNav
 *
 * "‹ December 2026 ›" bar: the arrows move a month (from a range, to the month
 * before or after it); on phone a swipe left or right on the bar does the same.
 *
 * @param {string} from - First month, YYYY-MM.
 * @param {string} to - Last month, YYYY-MM.
 * @param {(dir: 1 | -1) => void} onShift - Called with -1 (previous) or 1 (next).
 */
export const PeriodNav = ({ from, to, onShift }: { from: string; to: string; onShift: (dir: 1 | -1) => void }) => {
  const swipe = useSwipe(onShift);
  const label = from === to ? formatMonth(from) : formatMonthRange(from, to);
  return (
    <div
      {...swipe.bind}
      className="flex h-[60px] touch-pan-y select-none items-center justify-between gap-2 overflow-hidden rounded-[22px] bg-card px-2"
    >
      <button
        type="button"
        aria-label="Previous month"
        onClick={() => onShift(-1)}
        className="flex h-11 w-11 flex-none items-center justify-center rounded-full transition-colors hover:bg-panel"
      >
        <ChevronLeft size={22} strokeWidth={2} />
      </button>
      <span
        aria-live="polite"
        data-period-label
        style={swipe.contentStyle}
        className="truncate rounded-2xl bg-panel px-5 py-2 text-[17px] font-bold"
      >
        {label}
      </span>
      <button
        type="button"
        aria-label="Next month"
        onClick={() => onShift(1)}
        className="flex h-11 w-11 flex-none items-center justify-center rounded-full transition-colors hover:bg-panel"
      >
        <ChevronRight size={22} strokeWidth={2} />
      </button>
    </div>
  );
};

/**
 * CurrencyTabs
 *
 * Small segmented switch between the currencies a page has spending in
 * ($ / ៛ / Ks), in the same look as the add panel's switch. Shown only when
 * there is more than one.
 *
 * @param {string[]} list - Currency codes.
 * @param {string} value - Selected code.
 * @param {(code: string) => void} onChange - Called with the picked code.
 */
export const CurrencyTabs = ({ list, value, onChange }: { list: string[]; value: string; onChange: (code: string) => void }) => {
  if (list.length < 2) return null;
  return (
    <div role="radiogroup" aria-label="Currency" className="flex flex-none gap-0.5 rounded-[13px] bg-panel p-[3px]">
      {list.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={currencyName(c)}
          onClick={() => onChange(c)}
          className={`h-[34px] min-w-10 rounded-[10px] px-1.5 text-[15px] font-bold transition-colors ${
            value === c ? "bg-selected text-selected-foreground" : "text-foreground"
          }`}
        >
          {currencySymbol(c)}
        </button>
      ))}
    </div>
  );
};
