import { useEffect, useMemo, useRef, useState } from "react";
import { appStorage } from "@/demo/mode";
import { endAt, getDatabase, onValue, orderByKey, query, ref, remove, startAt, update } from "@/data/db";
import type { User } from "firebase/auth";
import { useSearchParams } from "react-router-dom";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, CircleMinus, CirclePlus, Pencil, Search, Trash2, X } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { usePanels, type ExpenseRecord } from "@/context/PanelContext";
import { app } from "@/firebaseConfig";
import TopBar from "@/layout/TopBar";
import MaskedAmount from "@/components/MaskedAmount";
import { useMask } from "@/context/MaskContext";
import { useLimits } from "@/context/LimitsContext";
import { useToast } from "@/components/Toast";
import CardLimitBar from "@/components/LimitBar";
import CategoryIcon from "@/components/CategoryIcon";
import DatePicker from "@/components/DatePicker";
import ConfirmDialog from "@/components/ConfirmDialog";
import MonthPicker from "@/components/DateFilter/MonthPicker";
import YearPicker from "@/components/DateFilter/YearPicker";
import RangePicker from "@/components/DateFilter/RangePicker";
import SwipeRow from "./SwipeRow";
import { Garland, GoldBorder, RowDeco, SnowCap } from "@/components/theme/Christmas";
import { getCategoryMeta } from "@/utils/CategoryConfig";
import { useCurrencies } from "@/context/CurrencyContext";
import {
  compareTotals,
  currencyCode,
  currencyName,
  shownCurrencies,
  divideTotals,
  formatMoney,
  formatTotals,
  hasAnyAmount,
  sumByCategoryAndCurrency,
  sumByCurrency,
  type CurrencyTotals,
} from "@/utils/money";
import {
  daysBetween,
  daysForAverage,
  daysInMonth,
  formatDay,
  formatMonth,
  shiftDay,
  shiftMonth,
  todayKey,
} from "@/utils/period";
import type { DateFilter } from "@/components/DateFilter/types";
import { useSwipe } from "@/hooks/useSwipe";
import Tip from "@/components/Tip";
import { ForestAnimal } from "@/components/theme/Forest";

type Mode = "day" | "month" | "year" | "range";

const MODES: { value: Mode; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
  { value: "range", label: "Range" },
];

interface Period {
  mode: Mode;
  /** First day key (YYYY-MM-DD), inclusive. */
  start: string;
  /** Last day key (YYYY-MM-DD), inclusive. */
  end: string;
}

type RawDay = Record<string, Omit<ExpenseRecord, "id" | "date">>;

/**
 * readPeriod
 *
 * Reads the period from the URL (?mode=day&date=… / month=… / year=… / start=…&end=…).
 * Defaults to the current month.
 *
 * @param {URLSearchParams} params - The URL search params.
 * @returns {Period} The period to show.
 */
function readPeriod(params: URLSearchParams): Period {
  const today = todayKey();
  const mode = (params.get("mode") as Mode) || "month";
  if (mode === "day") {
    const date = params.get("date") || today;
    return { mode, start: date, end: date };
  }
  if (mode === "year") {
    const year = params.get("year") || today.slice(0, 4);
    return { mode, start: `${year}-01-01`, end: `${year}-12-31` };
  }
  if (mode === "range") {
    const start = params.get("start") || `${today.slice(0, 7)}-01`;
    const end = params.get("end") || today;
    return start <= end ? { mode, start, end } : { mode, start: end, end: start };
  }
  const month = params.get("month") || today.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  return { mode: "month", start: `${month}-01`, end: `${month}-${String(daysInMonth(y, m)).padStart(2, "0")}` };
}

/**
 * periodParams
 *
 * Turns a period back into URL params (keeping the search text).
 *
 * @param {Period} p - The period.
 * @param {string} q - Search text.
 * @returns {Record<string, string>} The params.
 */
function periodParams(p: Period, q: string): Record<string, string> {
  const base: Record<string, string> = q ? { q } : {};
  if (p.mode === "day") return { ...base, mode: "day", date: p.start };
  if (p.mode === "year") return { ...base, mode: "year", year: p.start.slice(0, 4) };
  if (p.mode === "range") return { ...base, mode: "range", start: p.start, end: p.end };
  return { ...base, mode: "month", month: p.start.slice(0, 7) };
}

/**
 * switchMode
 *
 * Builds the period for another tab, keeping the user near the date they were looking at.
 *
 * @param {Period} p - Current period.
 * @param {Mode} mode - Tab to switch to.
 * @returns {Period} The new period.
 */
function switchMode(p: Period, mode: Mode): Period {
  const today = todayKey();
  const anchor = today >= p.start && today <= p.end ? today : p.start;
  const params = new URLSearchParams();
  params.set("mode", mode);
  if (mode === "day") params.set("date", anchor);
  if (mode === "month") params.set("month", anchor.slice(0, 7));
  if (mode === "year") params.set("year", anchor.slice(0, 4));
  if (mode === "range") {
    params.set("start", p.mode === "day" ? shiftDay(anchor, -6) : p.start);
    params.set("end", p.mode === "day" ? anchor : p.end > today ? today : p.end);
  }
  return readPeriod(params);
}

/**
 * shiftPeriod
 *
 * Moves the period one step back or forward (a day, a month, a year, or the range's length).
 *
 * @param {Period} p - Current period.
 * @param {number} dir - -1 for back, 1 for forward.
 * @returns {Period} The moved period.
 */
function shiftPeriod(p: Period, dir: number): Period {
  const params = new URLSearchParams();
  params.set("mode", p.mode);
  if (p.mode === "day") params.set("date", shiftDay(p.start, dir));
  if (p.mode === "month") params.set("month", shiftMonth(p.start.slice(0, 7), dir));
  if (p.mode === "year") params.set("year", String(Number(p.start.slice(0, 4)) + dir));
  if (p.mode === "range") {
    const len = daysBetween(p.start, p.end);
    params.set("start", shiftDay(p.start, dir * len));
    params.set("end", shiftDay(p.end, dir * len));
  }
  return readPeriod(params);
}

/**
 * periodLabel
 *
 * Text for the date control: "Mon, 21 Dec 2026", "December 2026", "2026" or "1 Dec – 22 Dec".
 *
 * @param {Period} p - The period.
 * @returns {string} The label.
 */
function periodLabel(p: Period): string {
  if (p.mode === "day") return formatDay(p.start, "full");
  if (p.mode === "month") return formatMonth(p.start.slice(0, 7));
  if (p.mode === "year") return p.start.slice(0, 4);
  const sameYear = p.start.slice(0, 4) === p.end.slice(0, 4);
  return `${formatDay(p.start, "short")}${sameYear ? "" : ` ${p.start.slice(0, 4)}`} – ${formatDay(p.end, "short")} ${p.end.slice(0, 4)}`;
}

/**
 * toDateFilter
 *
 * Converts a period to the older DateFilter shape (used by daysForAverage).
 *
 * @param {Period} p - The period.
 * @returns {DateFilter} The same period as a DateFilter.
 */
function toDateFilter(p: Period): DateFilter {
  if (p.mode === "day") return { mode: "daily", date: p.start };
  if (p.mode === "year") return { mode: "yearly", year: Number(p.start.slice(0, 4)) };
  if (p.mode === "range") return { mode: "range", rangeStart: p.start, rangeEnd: p.end };
  return { mode: "monthly", month: p.start.slice(0, 7) };
}

/**
 * bigCurrency
 *
 * The currency shown large on the blue card: the user's first currency, or the first
 * one with spending when that is zero.
 *
 * @param {CurrencyTotals} t - Totals.
 * @returns {string} A currency code.
 */
function bigCurrency(t: CurrencyTotals): string {
  const list = shownCurrencies(t);
  return list.find((c) => (t[c] ?? 0) > 0) ?? list[0];
}

/** Local storage key: "1" once the user has swiped a History row on phone. */
const SWIPE_HINT_KEY = "swipeHintSeen";

/** Web summary grid by the number of small tiles (other currencies + Top category + Avg per day). */
const SUMMARY_GRID: Record<number, { grid: string; span: string }> = {
  2: { grid: "md:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr]", span: "md:col-span-2" },
  3: { grid: "md:grid-cols-3 xl:grid-cols-[1.3fr_1fr_1fr_1fr]", span: "md:col-span-3" },
  4: { grid: "md:grid-cols-4 xl:grid-cols-[1.3fr_1fr_1fr_1fr_1fr]", span: "md:col-span-4" },
};

/**
 * History
 *
 * The full expense list (replaces the old Expenses page). Day / Month / Year /
 * Range tabs with a ‹ date › control, a summary row (spent per currency, top
 * category, average per day), category chips, and the list grouped by day
 * (by month in Year view). Web rows have Edit / Count in totals / Delete
 * buttons; phone rows open the editor on tap and show the same actions on a
 * left swipe. Until the user has swiped a row once (remembered on the device), a line
 * above the phone list says so and the first row slides open for a moment on each
 * visit. Rows marked "Not counted" are faded; "Don't count" shows a message with Undo; rows added this session say "New".
 * The period and search text live in the URL so links can open a given day.
 * Spending limits (while "Show on Home" is on): thin bars inside the blue summary
 * card. Day view shows each currency against its daily limit, Month view against
 * its monthly limit (the limits of that month).
 *
 * Firebase: one live key-range query on /expenses/users/{uid}/daily-expenses.
 *
 * @returns {JSX.Element} The History page.
 */
const History = () => {
  const { masked } = useMask();
  const { limitFor } = useLimits();
  const { currencies } = useCurrencies();
  // Phone: has the user swiped a row yet? Until then, show the hint and peek the first row.
  const [swipeKnown, setSwipeKnown] = useState(() => {
    try {
      return appStorage.getItem(SWIPE_HINT_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [peekDone, setPeekDone] = useState(false);
  const learnSwipe = () => {
    if (swipeKnown) return;
    setSwipeKnown(true);
    try {
      appStorage.setItem(SWIPE_HINT_KEY, "1");
    } catch {
      // Only a hint: fine if it cannot be remembered.
    }
  };
  const toast = useToast();
  const { currentUser } = useAuth() as unknown as { currentUser: User | null };
  const { openEditExpense, newExpenseIds } = usePanels();
  const [params, setParams] = useSearchParams();

  const period = useMemo(() => readPeriod(params), [params]);
  const q = params.get("q") ?? "";

  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ExpenseRecord | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [dayPickerOpen, setDayPickerOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const go = (p: Period) => setParams(periodParams(p, q), { replace: true });
  // One step back or forward. Counts from the last step, not the last redraw,
  // so two quick clicks (or swipes) move two steps.
  const latest = useRef(period);
  latest.current = period;
  const step = (dir: number) => {
    latest.current = shiftPeriod(latest.current, dir);
    go(latest.current);
  };
  // Phone: swipe the date control left (next) or right (previous), like its arrows.
  const swipe = useSwipe((dir) => step(dir));
  const setQuery = (text: string) => setParams(periodParams(period, text), { replace: true });

  // Live data for the period.
  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    const qy = query(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses`),
      orderByKey(),
      startAt(period.start),
      endAt(period.end)
    );
    return onValue(
      qy,
      (snap) => {
        const data = snap.val() as Record<string, RawDay> | null;
        const list: ExpenseRecord[] = [];
        if (data) {
          for (const [date, group] of Object.entries(data)) {
            if (date < period.start || date > period.end) continue;
            for (const [id, rec] of Object.entries(group ?? {})) list.push({ id, date, ...rec });
          }
        }
        setExpenses(list);
        setLoading(false);
      },
      (err) => {
        console.error("Failed to read expenses:", err);
        setError("Failed to load expenses. Please try again.");
        setLoading(false);
      }
    );
  }, [currentUser, period.start, period.end]);

  // Reset the category filter when the period changes.
  useEffect(() => setCategory(null), [period.start, period.end]);

  // Search filters first; totals and chips follow the search.
  const searched = useMemo(() => {
    const text = q.trim().toLowerCase();
    if (!text) return expenses;
    return expenses.filter(
      (e) =>
        (e.name ?? "").toLowerCase().includes(text) ||
        (e.note ?? "").toLowerCase().includes(text) ||
        (e.category ?? "").toLowerCase().includes(text)
    );
  }, [expenses, q]);

  // `currencies` is a dependency: totals always hold every chosen currency.
  const totals = useMemo(() => sumByCurrency(searched), [searched, currencies]);
  const byCategory = useMemo(() => sumByCategoryAndCurrency(searched), [searched, currencies]);
  const categories = useMemo(
    () =>
      Object.entries(byCategory)
        .filter(([, t]) => hasAnyAmount(t))
        .sort(([, a], [, b]) => compareTotals(a, b)),
    [byCategory]
  );
  // Keep categories whose items are all "Not counted" selectable too.
  const extraCategories = useMemo(() => {
    const shown = new Set(categories.map(([c]) => c));
    return [...new Set(searched.map((e) => e.category || "Others"))].filter((c) => !shown.has(c));
  }, [categories, searched]);

  const visible = useMemo(
    () => (category ? searched.filter((e) => (e.category || "Others") === category) : searched),
    [searched, category]
  );

  const days = daysForAverage(toDateFilter(period));
  const avg = days ? divideTotals(totals, days) : null;
  const big = bigCurrency(totals);
  const otherCurrencies = shownCurrencies(totals).filter((c) => c !== big && (totals[c] ?? 0) > 0);
  // Web: a tile for every other currency (chosen, or with spending), even at 0.
  const otherTiles = shownCurrencies(totals).filter((c) => c !== big);
  const countedItems = searched.filter((e) => e.active !== false).length;

  // Groups: by day, or by month in Year view. Newest first.
  const groups = useMemo(() => {
    const map = new Map<string, ExpenseRecord[]>();
    for (const e of visible) {
      const key = period.mode === "year" ? e.date.slice(0, 7) : e.date;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(e);
    }
    return [...map.entries()]
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .map(([key, items]) => ({
        key,
        label: period.mode === "year" ? formatMonth(key) : formatDay(key, "medium"),
        total: sumByCurrency(items),
        items: items.sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1)),
      }));
  }, [visible, period.mode]);

  /**
   * toggleActive
   *
   * Counts an expense in totals or leaves it out (a missing "active" counts as true).
   *
   * @param {ExpenseRecord} e - The expense.
   */
  const toggleActive = async (e: ExpenseRecord, undo = false) => {
    if (!currentUser) return;
    const counted = e.active === false; // the new state
    try {
      await update(ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses/${e.date}/${e.id}`), {
        active: counted,
      });
      if (!undo)
        toast.show({
          message: (
            <>
              <b>{e.name}</b> {counted ? "counts in totals again" : "won't count in totals"}
            </>
          ),
          action: { label: "Undo", onClick: () => void toggleActive({ ...e, active: counted }, true) },
        });
    } catch (err) {
      console.error("Failed to toggle expense:", err);
      setError("Failed to update. Please try again.");
    }
  };

  /**
   * confirmDelete
   *
   * Deletes the expense staged in "deleting".
   */
  const confirmDelete = async () => {
    if (!deleting || !currentUser) return;
    setDeleteBusy(true);
    try {
      await remove(
        ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses/${deleting.date}/${deleting.id}`)
      );
      setDeleting(null);
    } catch (err) {
      console.error("Failed to delete expense:", err);
      setError("Failed to delete. Please try again.");
    } finally {
      setDeleteBusy(false);
    }
  };

  /* ── Controls ── */

  const tabs = (
    <div
      role="tablist"
      aria-label="Period"
      className="grid grid-cols-4 gap-1 rounded-[18px] bg-card p-1 md:flex md:rounded-[20px] md:p-[5px]"
    >
      {MODES.map((m) => (
        <button
          key={m.value}
          type="button"
          role="tab"
          aria-selected={period.mode === m.value}
          onClick={() => go(switchMode(period, m.value))}
          className={`h-10 rounded-[14px] text-sm font-semibold transition-colors md:h-[46px] md:rounded-[15px] md:px-3.5 md:text-[15px] 2xl:px-[18px] ${
            period.mode === m.value ? "bg-selected text-selected-foreground" : "text-foreground"
          }`}
        >
          {m.label}
        </button>
      ))}
    </div>
  );

  const labelButtonClass =
    "flex h-[42px] items-center gap-2 whitespace-nowrap rounded-[13px] bg-panel px-3 text-base font-bold md:h-11 md:rounded-[14px]";

  const pickerContent =
    period.mode === "month" ? (
      <MonthPicker
        selected={period.start.slice(0, 7)}
        onSelect={(m) => {
          go(readPeriod(new URLSearchParams({ mode: "month", month: m })));
          setPopoverOpen(false);
        }}
      />
    ) : period.mode === "year" ? (
      <YearPicker
        selected={Number(period.start.slice(0, 4))}
        onSelect={(y) => {
          go(readPeriod(new URLSearchParams({ mode: "year", year: String(y) })));
          setPopoverOpen(false);
        }}
      />
    ) : (
      <RangePicker
        rangeStart={period.start}
        rangeEnd={period.end}
        onSelect={(start, end) => {
          go(readPeriod(new URLSearchParams({ mode: "range", start, end })));
          setPopoverOpen(false);
        }}
      />
    );

  const dateControl = (
    <div
      {...swipe.bind}
      className="flex h-[52px] touch-pan-y select-none items-center justify-between gap-1 overflow-hidden rounded-[18px] bg-card px-1 md:h-[56px] md:rounded-[20px] md:px-1.5"
    >
      <button
        type="button"
        aria-label="Previous"
        onClick={() => step(-1)}
        className="flex h-11 w-11 items-center justify-center"
      >
        <ChevronLeft size={22} />
      </button>
      {period.mode === "day" ? (
        <button
          type="button"
          onClick={() => setDayPickerOpen(true)}
          style={swipe.contentStyle}
          className={labelButtonClass}
          aria-label={`${periodLabel(period)}. Change date`}
        >
          <CalendarDays size={18} strokeWidth={1.8} />
          {periodLabel(period)}
        </button>
      ) : (
        <Popover.Root open={popoverOpen} onOpenChange={setPopoverOpen}>
          <Popover.Trigger asChild>
            <button
              type="button"
              style={swipe.contentStyle}
              className={labelButtonClass}
              aria-label={`${periodLabel(period)}. Change`}
            >
              <CalendarDays size={18} strokeWidth={1.8} />
              {periodLabel(period)}
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="center"
              sideOffset={8}
              className="z-50 w-[320px] rounded-[26px] bg-card p-4 text-foreground shadow-panel"
            >
              {pickerContent}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
      <button
        type="button"
        aria-label="Next"
        onClick={() => step(1)}
        className="flex h-11 w-11 items-center justify-center"
      >
        <ChevronRight size={22} />
      </button>
    </div>
  );

  const searchBox = (
    <label className="flex h-[52px] items-center gap-2.5 rounded-[18px] bg-card px-4 text-muted-foreground md:h-[56px] md:w-[200px] md:rounded-[20px] 2xl:w-[260px]">
      <Search size={20} strokeWidth={1.8} />
      <input
        type="search"
        aria-label="Search expenses"
        placeholder="Search"
        value={q}
        onChange={(e) => setQuery(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
      />
      {q && (
        <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="flex h-8 w-8 items-center justify-center">
          <X size={16} />
        </button>
      )}
    </label>
  );

  /* ── Summary ── */

  const spentLabel =
    period.mode === "day"
      ? "Spent this day"
      : period.mode === "month"
      ? `Spent in ${formatMonth(period.start.slice(0, 7), "name")}`
      : period.mode === "year"
      ? `Spent in ${period.start.slice(0, 4)}`
      : "Spent in this range";

  const topCategory = categories[0]?.[0] ?? "–";

  // Spending limits: day view against the daily limit, month view against the monthly
  // one, for each currency that has one (all counted expenses, whatever the search).
  const limitKind = period.mode === "day" ? "day" : period.mode === "month" ? "month" : null;
  const limitRows = limitKind
    ? shownCurrencies(totals).flatMap((c) => {
        const l = limitFor(c, period.start.slice(0, 7))[limitKind];
        return l ? [{ c, l }] : [];
      })
    : [];
  const periodSpent = sumByCurrency(expenses);
  // The limit bars, inside the blue summary card.
  const limitBars = limitRows.length > 0 && (
    <div className="flex flex-col gap-2.5">
      {limitRows.map(({ c, l }) => (
        <CardLimitBar
          key={c}
          label={limitKind === "day" ? "Daily limit" : "Monthly limit"}
          spent={periodSpent[c] ?? 0}
          limit={l}
          currency={c}
        />
      ))}
    </div>
  );

  const summaryWeb = (
    <div className={`hidden gap-3.5 md:grid ${(SUMMARY_GRID[otherTiles.length + 2] ?? SUMMARY_GRID[4]).grid}`}>
      <div
        className={`xm-host flex flex-col rounded-[26px] bg-money xl:col-span-1 px-[22px] py-[18px] text-white ${(SUMMARY_GRID[otherTiles.length + 2] ?? SUMMARY_GRID[4]).span}`}
      >
        <GoldBorder inset={6} radius={20} />
        <SnowCap seed={11} />
        <span className="text-sm opacity-90">{spentLabel}</span>
        <MaskedAmount className="text-[34px] font-bold">{formatMoney(totals[big] ?? 0, big)}</MaskedAmount>
        {limitBars && <div className="mt-auto pt-3">{limitBars}</div>}
      </div>
      {[
        ...otherTiles.slice(0, 2).map((c) => ({
          label: currencyName(c),
          value: <MaskedAmount>{formatMoney(totals[c] ?? 0, c)}</MaskedAmount>,
        })),
        { label: "Top category", value: topCategory },
        {
          label: "Avg per day",
          value: avg ? (
            // Hover: the average in every currency, one per line (no tooltip while amounts are hidden).
            <Tip
              label={
                masked ? null : (
                  <span className="flex flex-col">
                    {formatTotals(avg)
                      .split(" · ")
                      .map((t) => (
                        <span key={t}>{t}</span>
                      ))}
                  </span>
                )
              }
            >
              <span>
                <MaskedAmount>{formatMoney(avg[big] ?? 0, big)}</MaskedAmount>
              </span>
            </Tip>
          ) : (
            "–"
          ),
        },
      ].map((t) => (
        <div key={t.label} className="flex min-w-0 flex-col rounded-[26px] bg-card px-[22px] py-[18px]">
          <span className="text-sm text-muted-foreground">{t.label}</span>
          <span className="truncate text-lg font-bold xl:text-[22px] 2xl:text-[26px]">{t.value}</span>
        </div>
      ))}
    </div>
  );

  const summaryPhone = (
    <div className="xm-host flex flex-col gap-3 rounded-[24px] bg-money px-[18px] py-3.5 text-white md:hidden">
      <GoldBorder inset={6} radius={18} />
      <SnowCap seed={11} />
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <span className="text-[13px] opacity-90">{spentLabel}</span>
          <MaskedAmount className="truncate text-[30px] font-bold">{formatMoney(totals[big] ?? 0, big)}</MaskedAmount>
        </div>
        <div className="flex flex-col items-end gap-1 text-[13px] font-semibold">
          {otherCurrencies.map((c) => (
            <MaskedAmount key={c} className="rounded-full bg-white/15 px-2.5 py-0.5">
              {formatMoney(totals[c], c)}
            </MaskedAmount>
          ))}
          <span className="opacity-90">
            {countedItems} {countedItems === 1 ? "item" : "items"}
          </span>
        </div>
      </div>
      {limitBars}
    </div>
  );

  /* ── Chips ── */

  const chip = (key: string | null, label: string, amount: string, color: string) => {
    const selected = category === key;
    return (
      <button
        key={label}
        type="button"
        aria-pressed={selected}
        onClick={() => setCategory(selected && key !== null ? null : key)}
        className={`flex h-10 flex-none items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold md:h-[42px] md:gap-2 md:px-4 md:text-[15px] ${
          selected ? "bg-selected text-selected-foreground" : "bg-card text-foreground"
        }`}
      >
        <span className="h-2 w-2 rounded-full md:h-2.5 md:w-2.5" style={{ background: color }} />
        {label}
        {amount && <MaskedAmount className="font-bold">{amount}</MaskedAmount>}
      </button>
    );
  };

  const chips = (categories.length > 0 || extraCategories.length > 0) && (
    <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-[18px] sm:px-[18px] md:mx-0 md:flex-wrap md:px-0">
      {chip(null, "All", "", category === null ? "var(--selected-foreground)" : "var(--foreground)")}
      {categories.map(([cat, t]) => chip(cat, cat, formatTotals(t), getCategoryMeta(cat).color))}
      {extraCategories.map((cat) => chip(cat, cat, "", getCategoryMeta(cat).color))}
    </div>
  );

  /* ── Rows ── */

  const tag = (e: ExpenseRecord) =>
    e.active === false ? (
      <span className="text-[11px] font-bold text-muted-foreground md:text-[13px]">Not counted</span>
    ) : newExpenseIds.has(e.id) ? (
      <span className="rounded-md bg-highlight px-1.5 py-0.5 text-xs font-bold text-link md:text-[13px]">New</span>
    ) : null;

  const actionButton = (label: string, onClick: () => void, icon: React.ReactNode) => (
    <Tip
      label={
        label.startsWith("Delete ")
          ? "Delete"
          : label.startsWith("Edit ")
          ? "Edit"
          : label.startsWith("Count ")
          ? "Count in totals"
          : "Don't count in totals"
      }
    >
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full border-[1.5px] border-foreground"
      >
        {icon}
      </button>
    </Tip>
  );

  const webRow = (e: ExpenseRecord) => {
    const off = e.active === false;
    return (
      <div className="hidden h-16 items-center gap-2.5 border-t border-border md:pointer-fine:flex lg:flex lg:gap-4">
        <div className={`xm-host flex min-w-0 flex-1 items-center gap-3 lg:gap-4 ${off ? "opacity-45" : ""}`}>
          <RowDeco seed={`w${e.id}`} />
          <CategoryIcon category={e.category} size={42} />
          <span className="hidden w-[150px] flex-none truncate text-sm text-muted-foreground lg:block">
            {e.category}
            {period.mode === "year" && <span className="block text-xs">{formatDay(e.date, "medium")}</span>}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[17px] font-bold">
              {e.name}
              {e.note && <span className="ml-2 text-sm font-normal text-muted-foreground">{e.note}</span>}
            </span>
            {/* Narrow PC window: category (and date in Year) under the name. */}
            {(period.mode === "year" || e.name !== e.category) && (
              <span className="truncate text-xs text-muted-foreground lg:hidden">
                {[e.name !== e.category && e.category, period.mode === "year" && formatDay(e.date, "medium")]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </span>
          {tag(e)}
          <MaskedAmount className="w-[96px] flex-none text-right text-[17px] font-bold lg:w-[120px]">
            {formatMoney(Number(e.amount), currencyCode(e.currency))}
          </MaskedAmount>
        </div>
        {actionButton(`Edit ${e.name}`, () => openEditExpense(e), <Pencil size={17} strokeWidth={1.8} />)}
        {actionButton(
          off ? `Count ${e.name} in totals` : `Don't count ${e.name} in totals`,
          () => toggleActive(e),
          off ? <CirclePlus size={18} strokeWidth={1.8} /> : <CircleMinus size={18} strokeWidth={1.8} />
        )}
        {actionButton(`Delete ${e.name}`, () => setDeleting(e), <Trash2 size={17} strokeWidth={1.8} />)}
      </div>
    );
  };

  const phoneRow = (e: ExpenseRecord, first: boolean) => {
    const off = e.active === false;
    return (
      <div className="border-t border-border md:pointer-fine:hidden lg:hidden">
        <SwipeRow
          name={e.name}
          off={off}
          onTap={() => openEditExpense(e)}
          onToggle={() => toggleActive(e)}
          onDelete={() => setDeleting(e)}
          peek={first && !swipeKnown && !peekDone}
          onPeekEnd={() => setPeekDone(true)}
          onSwiped={learnSwipe}
        >
          <div className={`xm-host flex h-[60px] items-center gap-3 ${off ? "opacity-45" : ""}`}>
            <RowDeco seed={e.id} />
            <CategoryIcon category={e.category} size={36} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[15px] font-bold">{e.name}</span>
              {(e.note || period.mode === "year") && (
                <span className="truncate text-xs text-muted-foreground">
                  {period.mode === "year" ? formatDay(e.date, "medium") : e.note}
                </span>
              )}
            </span>
            {tag(e)}
            <MaskedAmount className="text-[15px] font-bold">{formatMoney(Number(e.amount), currencyCode(e.currency))}</MaskedAmount>
          </div>
        </SwipeRow>
      </div>
    );
  };

  const emptyText =
    q.trim() !== ""
      ? `Nothing matches "${q.trim()}".`
      : period.mode === "day"
      ? "No expenses for this day."
      : period.mode === "month"
      ? "No expenses for this month."
      : period.mode === "year"
      ? "No expenses for this year."
      : "No expenses for this range.";

  return (
    <>
      <TopBar
        title="History"
        addDate={period.mode === "day" ? period.start : undefined}
        controls={
          <>
            {tabs}
            {dateControl}
            <div className="hidden flex-1 md:block" />
            <div className="hidden md:block">{searchBox}</div>
          </>
        }
      />
      <div className="md:hidden">{searchBox}</div>

      {error && <div className="rounded-2xl bg-warn/10 px-4 py-3 text-sm font-medium text-warn">{error}</div>}

      {loading ? (
        <div className="flex flex-col gap-3.5" aria-busy="true" aria-label="Loading">
          <div className="h-[84px] animate-pulse rounded-[26px] bg-card" />
          <div className="h-10 w-2/3 animate-pulse rounded-full bg-card" />
          <div className="h-[320px] animate-pulse rounded-[32px] bg-card" />
        </div>
      ) : (
        <>
          {summaryWeb}
          {summaryPhone}
          {chips}
          {groups.length > 0 && !swipeKnown && (
            <p data-photo-chip="center" className="-mb-1 flex items-center justify-center gap-1.5 px-2 text-[13px] font-semibold text-muted-foreground md:pointer-fine:hidden lg:hidden">
              <ChevronsLeft size={16} className="text-link" />
              Swipe a row left to delete it or not count it.
            </p>
          )}

          <section data-tall className="xm-host rounded-[26px] bg-card px-4 pb-2 pt-1 md:rounded-[32px] md:px-7 md:pb-5 md:pt-2">
            {groups.length === 0 ? (
              <div className="flex flex-col items-center gap-1 py-14 text-center">
                <ForestAnimal name="frog" inline />
                <p className="text-base font-semibold">{emptyText}</p>
                {!q && <p className="text-sm text-muted-foreground">Use Add expense to log one.</p>}
              </div>
            ) : (
              groups.map((g) => (
                <div key={g.key}>
                  <div className="xm-host flex items-baseline justify-between gap-3 pb-1 pt-3 md:pb-1.5 md:pt-[18px]">
                    <RowDeco seed={`d${g.key}`} />
                    {period.mode === "year" ? (
                      <button
                        type="button"
                        onClick={() => go(readPeriod(new URLSearchParams({ mode: "month", month: g.key })))}
                        className="text-[15px] font-bold text-link md:text-lg"
                      >
                        {g.label}
                      </button>
                    ) : period.mode === "day" ? (
                      <span className="text-[15px] font-bold md:text-lg">
                        {g.items.length} {g.items.length === 1 ? "item" : "items"}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => go(readPeriod(new URLSearchParams({ mode: "day", date: g.key })))}
                        className="text-[15px] font-bold md:text-lg"
                      >
                        {g.label}
                      </button>
                    )}
                    <MaskedAmount className="text-right text-[15px] font-bold text-muted-foreground md:text-base">
                      {formatTotals(g.total)}
                    </MaskedAmount>
                  </div>
                  {g.items.map((e) => (
                    <div key={e.id}>
                      {webRow(e)}
                      {phoneRow(e, e.id === groups[0].items[0].id)}
                    </div>
                  ))}
                </div>
              ))
            )}
            <SnowCap seed={23} />
            {groups.length > 0 && <Garland />}
            {/* Forest: a rabbit sitting at the end of the list. */}
            {groups.length > 0 && <ForestAnimal name="rabbit" inline />}
          </section>
        </>
      )}

      <DatePicker
        open={dayPickerOpen}
        value={period.start}
        onClose={() => setDayPickerOpen(false)}
        onConfirm={(d) => {
          setDayPickerOpen(false);
          go(readPeriod(new URLSearchParams({ mode: "day", date: d })));
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete expense?"
        message={
          deleting && (
            <>
              <strong className="text-foreground">{deleting.name}</strong> ·{" "}
              <MaskedAmount>{formatMoney(Number(deleting.amount), currencyCode(deleting.currency))}</MaskedAmount> on{" "}
              {formatDay(deleting.date, "medium")}.
              This cannot be undone.
            </>
          )
        }
        confirmLabel="Delete"
        danger
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
};

export default History;
