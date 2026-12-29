import { useEffect, useMemo, useState } from "react";
import {
  endAt,
  get,
  getDatabase,
  onValue,
  orderByKey,
  query,
  ref,
  startAt,
  update,
} from "@/data/db";
import type { User } from "firebase/auth";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUp, CalendarDays, CircleMinus, CirclePlus, Columns3, Pencil, Search, Sparkles } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { usePanels, type ExpenseRecord } from "@/context/PanelContext";
import { app } from "@/firebaseConfig";
import TopBar from "@/layout/TopBar";
import PeriodButton, { type MonthPeriod } from "@/components/PeriodButton";
import { monthsBetween } from "@/components/MonthRangePicker";
import MaskedAmount from "@/components/MaskedAmount";
import CategoryIcon from "@/components/CategoryIcon";
import DatePicker from "@/components/DatePicker";
import LineChart, { type LinePoint } from "@/components/charts/LineChart";
import Donut, { type DonutSlice } from "@/components/charts/Donut";
import CurrencyCards from "./CurrencyCards";
import TopTitles from "./TopTitles";
import { spendingPath } from "@/utils/titles";
import { useCurrencies } from "@/context/CurrencyContext";
import {
  currencyCode,
  currencySymbol,
  shownCurrencies,
  formatMoney,
  formatTotals,
  sumByCategoryAndCurrency,
  sumByCurrency,
  type CurrencyTotals,
} from "@/utils/money";
import {
  daysForAverage,
  daysInMonth,
  formatDay,
  formatMonth,
  formatMonthRange,
  previousMonthSameDays,
  shiftMonth,
  todayKey,
} from "@/utils/period";
import Tip from "@/components/Tip";
import { TileLimit } from "@/components/LimitBar";
import LimitsSheet from "@/components/LimitsSheet";
import { useLimits } from "@/context/LimitsContext";
import { useToast } from "@/components/Toast";
import { CategoryDeco, SnowCap } from "@/components/theme/Christmas";
import { FirSprays, ForestAnimal, ForestChartPals, ForestVine, type SprayPlan } from "@/components/theme/Forest";
import { NyHero, NyHills, NySpark } from "@/components/theme/NewYear";

/** Donut colors for the top 3 categories and "Others" (theme colors; see --donut-* in index.css). */
const DONUT_COLORS = ["var(--donut-1)", "var(--donut-2)", "var(--donut-3)", "var(--donut-4)"];

type RawDay = Record<string, Omit<ExpenseRecord, "id" | "date">>;

/**
 * flattenMonth
 *
 * Turns a date-bucketed snapshot value into a flat list of expenses.
 *
 * @param {Record<string, RawDay> | null} data - Snapshot value keyed by YYYY-MM-DD.
 * @returns {ExpenseRecord[]} Flat list.
 */
function flattenMonth(data: Record<string, RawDay> | null): ExpenseRecord[] {
  if (!data) return [];
  const out: ExpenseRecord[] = [];
  for (const [date, group] of Object.entries(data)) {
    for (const [id, rec] of Object.entries(group ?? {})) out.push({ id, date, ...rec });
  }
  return out;
}

/**
 * currentMonth
 *
 * @returns {string} This month as YYYY-MM.
 */
function currentMonth(): string {
  return todayKey().slice(0, 7);
}

/**
 * Card
 *
 * White rounded card used on the dashboard (`xm-host`: theme decoration can sit in it).
 * `fir` puts Forest fir branches in its corners (nothing in other themes).
 */
const Card = ({ children, className = "", fir }: { children: React.ReactNode; className?: string; fir?: SprayPlan[] }) => (
  <section data-ny-host className={`xm-host rounded-[28px] bg-card md:rounded-[32px] ${className}`}>
    {/* Forest: leaves where `fir` says, and a vine in a free top-right corner. */}
    <FirSprays plan={fir ?? []} />
    {children}
  </section>
);

/** Forest leaves on Home cards (corners to try; Today: one in the top-right, owner 2026-12-29). */
const FIR_TILES: Record<string, SprayPlan[]> = {
  Today: [["tr", 62]],
  "Avg / day": [["br", 64]],
  "Days left": [["br", 58]],
};
const FIR_BY_CATEGORY: SprayPlan[] = [["bl", 100], ["br", 100]];

/**
 * Dashboard
 *
 * Home page: the overview of one month or a run of months (the period button).
 * Money card stack (one card per currency), quick buttons, a spending line chart,
 * "By category" donut (top 3 + Others; a legend row opens that category's page),
 * "Top titles" (each category's biggest title, see TopTitles) and a list card.
 * Charts follow the currency on the front card. Data updates live.
 * - Spending limits (Me → Spending limits, while "Show on Home" is on), with the
 *   limits of the month shown: the monthly limit is a thin bar on each money card
 *   (tap it to open the limits window on that month); this month, today's limit and
 *   the "Safe daily pace" go in the Today and Days left tiles (on PC, two tiles of
 *   the same look under the cards).
 * - This month: stats Today / Avg a day / Days left, daily chart compared with the
 *   same days of the month before, and today's expenses.
 * - Another month: stats Avg a day / Spent days / Biggest day, the daily chart,
 *   and the biggest expenses of that month. Nothing about today is shown.
 * - A range: totals for all its months, stats Avg a month / Saved / Months, a
 *   chart with one point per month, and the biggest expenses of the range.
 * "?month=YYYY-MM" in the URL opens that month (used by Compare). On phone, a swipe
 * on the month button moves to the next or previous month (or range).
 *
 * Firebase: range query on /daily-expenses (orderByKey, from-01..to-99), today's
 * day node, /income (orderByKey, from..to), and the previous month's same days.
 *
 * @returns {JSX.Element} The dashboard page.
 */
const Dashboard = () => {
  const { currentUser } = useAuth() as unknown as { currentUser: User | null };
  const { limitFor } = useLimits();
  const { currencies } = useCurrencies();
  const toast = useToast();
  const [limitsOpen, setLimitsOpen] = useState(false);
  const { openAddExpense, openAddIncome, openEditExpense } = usePanels();
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();
  const [period, setPeriod] = useState<MonthPeriod>(() => {
    const asked = searchParams.get("month");
    const m = asked && /^\d{4}-\d{2}$/.test(asked) ? asked : currentMonth();
    return { from: m, to: m };
  });
  // Read "?month=" once, then take it out of the URL so a reload shows the period picked later.
  useEffect(() => {
    if (searchParams.has("month")) setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The card the user brought forward (null = the first card).
  const [frontPick, setFront] = useState<string | null>(null);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [todayItems, setTodayItems] = useState<ExpenseRecord[]>([]);
  const [income, setIncome] = useState<CurrencyTotals>(() => sumByCurrency([]));
  const [prevTotals, setPrevTotals] = useState<CurrencyTotals | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");

  const today = todayKey();
  const isRange = period.from !== period.to;
  const month = period.from;
  const isCurrentMonth = !isRange && month === currentMonth();
  const rangeMonths = useMemo(() => monthsBetween(period.from, period.to), [period.from, period.to]);
  const periodName = formatMonthRange(period.from, period.to);
  // Swipe on the month button (phone): one month, or a range moves by its own length.
  const shiftPeriod = (dir: 1 | -1) => {
    const step = dir * rangeMonths.length;
    setPeriod({ from: shiftMonth(period.from, step), to: shiftMonth(period.to, step) });
  };
  const [y, m] = month.split("-").map(Number);
  const monthDays = daysInMonth(y, m);
  const uptoDay = isCurrentMonth ? Number(today.slice(8)) : monthDays;

  // Expenses of the period (live).
  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    const q = query(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses`),
      orderByKey(),
      startAt(`${period.from}-01`),
      endAt(`${period.to}-99`)
    );
    return onValue(
      q,
      (snap) => {
        setExpenses(flattenMonth(snap.val() as Record<string, RawDay> | null));
        setLoading(false);
      },
      (err) => {
        console.error("Dashboard expenses failed:", err);
        setError("Failed to load data. Please try again.");
        setLoading(false);
      }
    );
  }, [currentUser, period.from, period.to]);

  // Today's expenses (live), shown when this month is selected.
  useEffect(() => {
    if (!currentUser) return;
    return onValue(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses/${today}`),
      (snap) => {
        const val = snap.val() as RawDay | null;
        setTodayItems(val ? Object.entries(val).map(([id, rec]) => ({ id, date: today, ...rec })) : []);
      },
      (err) => console.error("Today's expenses failed:", err)
    );
  }, [currentUser, today]);

  // Income for the period (live, so a new income shows at once). Income is kept per month.
  useEffect(() => {
    if (!currentUser) return;
    return onValue(
      query(
        ref(getDatabase(app), `expenses/users/${currentUser.uid}/income`),
        orderByKey(),
        startAt(period.from),
        endAt(period.to)
      ),
      (snap) => {
        const records: { amount: number; currency: string }[] = [];
        snap.forEach((monthNode) => {
          monthNode.forEach((child) => {
            const v = child.val() as { amount?: number; currency?: string };
            records.push({ amount: Number(v.amount ?? 0), currency: v.currency ?? "$" });
          });
        });
        setIncome(sumByCurrency(records));
      },
      (err) => console.error("Income failed:", err)
    );
  }, [currentUser, period.from, period.to]);

  // Same days of the previous month, for "x% more/less than Nov 1 – 22".
  const prev = useMemo(() => previousMonthSameDays(month, uptoDay), [month, uptoDay]);
  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    setPrevTotals(null);
    if (isRange) return; // no "more/less than" line for a range
    get(
      query(
        ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses`),
        orderByKey(),
        startAt(prev.start),
        endAt(prev.end)
      )
    )
      .then((snap) => {
        if (!cancelled) setPrevTotals(sumByCurrency(flattenMonth(snap.val() as Record<string, RawDay> | null)));
      })
      .catch((err) => console.error("Previous month failed:", err));
    return () => {
      cancelled = true;
    };
  }, [currentUser, prev.start, prev.end, isRange]);

  // `currencies` is a dependency: totals always hold every chosen currency.
  const spent = useMemo(() => sumByCurrency(expenses), [expenses, currencies]);
  const byCategory = useMemo(() => sumByCategoryAndCurrency(expenses), [expenses, currencies]);
  const todayTotals = useMemo(() => sumByCurrency(todayItems), [todayItems, currencies]);
  // One card per chosen currency, plus a removed one that has money in this period.
  const cards = shownCurrencies(spent, income);
  const front = frontPick && cards.includes(frontPick) ? frontPick : cards[0];

  const monthShort = formatMonth(month, "short").split(" ")[0];
  const periodLabel = isCurrentMonth ? `${monthShort} 1 – ${uptoDay}` : periodName;
  const prevShort = formatMonth(prev.month, "short").split(" ")[0];
  const prevLabel = isCurrentMonth ? `${prevShort} 1 – ${prev.endDay}` : formatMonth(prev.month, "name");

  const avgDays = daysForAverage({ mode: "monthly", month });
  const avgPerDay = avgDays ? (spent[front] ?? 0) / avgDays : null;
  const daysLeft = isCurrentMonth ? monthDays - uptoDay : month > currentMonth() ? monthDays : 0;

  // Comparison with the previous month in the front currency.
  let compare: { text: string; worse: boolean } | null = null;
  if (prevTotals && prevTotals[front] > 0) {
    const pct = Math.round(((spent[front] - prevTotals[front]) / prevTotals[front]) * 100);
    compare =
      pct === 0
        ? { text: `Same as ${prevLabel}`, worse: false }
        : { text: `${Math.abs(pct)}% ${pct > 0 ? "more" : "less"} than ${prevLabel}`, worse: pct > 0 };
  }

  // Spending per day and per month in the front currency (counted expenses only).
  const { perDay, perMonth } = useMemo(() => {
    const day: Record<string, number> = {};
    const mon: Record<string, number> = {};
    for (const e of expenses) {
      if (e.active === false || currencyCode(e.currency) !== front) continue;
      day[e.date] = (day[e.date] ?? 0) + Number(e.amount);
      const mk = e.date.slice(0, 7);
      mon[mk] = (mon[mk] ?? 0) + Number(e.amount);
    }
    return { perDay: day, perMonth: mon };
  }, [expenses, front]);

  // Line chart: one point per day up to today (whole month for past months),
  // or one point per month for a range (months after this one are left out).
  const linePoints: LinePoint[] = useMemo(() => {
    if (isRange) {
      // Month names only under the chart (the tooltip has the year), so twelve fit on a phone.
      return rangeMonths
        .filter((mk) => mk <= currentMonth())
        .map((mk) => {
          const v = perMonth[mk] ?? 0;
          const name = formatMonth(mk, "short");
          return { label: name.split(" ")[0], value: v, tip: `${formatMoney(v, front)} · ${name}` };
        });
    }
    const count = month > currentMonth() ? 0 : uptoDay;
    return Array.from({ length: count }, (_, i) => {
      const key = `${month}-${String(i + 1).padStart(2, "0")}`;
      const v = perDay[key] ?? 0;
      return { label: String(i + 1), value: v, tip: `${formatMoney(v, front)} · ${formatDay(key, "short")}` };
    });
  }, [isRange, rangeMonths, perMonth, perDay, front, month, uptoDay]);

  // Another month: days with any counted spending, and the day with the most (front currency).
  const spentDays = new Set(expenses.filter((e) => e.active !== false).map((e) => e.date)).size;
  const biggestDay = Object.entries(perDay).sort((a, b) => b[1] - a[1])[0] ?? null;

  // Range: average a month over finished months that have spending in this currency
  // (empty months and the month still running would pull it down), and the share of income saved.
  const avgMonths = rangeMonths.filter((mk) => mk < currentMonth() && (perMonth[mk] ?? 0) >= 0.005);
  const avgPerMonth = avgMonths.length ? avgMonths.reduce((s, mk) => s + perMonth[mk], 0) / avgMonths.length : null;
  const incomeFront = income[front] ?? 0;
  const savedPct = incomeFront >= 0.005 ? Math.round(((incomeFront - (spent[front] ?? 0)) / incomeFront) * 100) : null;

  // Biggest expenses of the period in the front currency (another month or a range).
  const biggest = useMemo(
    () =>
      expenses
        .filter((e) => e.active !== false && currencyCode(e.currency) === front && Number(e.amount) > 0)
        .sort((a, b) => Number(b.amount) - Number(a.amount))
        .slice(0, 5),
    [expenses, front]
  );

  // Donut: top 3 categories in the front currency + Others.
  const { slices, donutTotal } = useMemo(() => {
    const rows = Object.entries(byCategory)
      .map(([cat, t]) => ({ label: cat, value: t[front] ?? 0 }))
      .filter((r) => r.value > 0)
      .sort((a, b) => b.value - a.value);
    // The "Others" category always goes into the "Others" slice, so it is never shown twice.
    const named = rows.filter((r) => r.label !== "Others");
    const top = named.slice(0, 3);
    const rest =
      named.slice(3).reduce((s, r) => s + r.value, 0) +
      (rows.find((r) => r.label === "Others")?.value ?? 0);
    const list: DonutSlice[] = top.map((r, i) => ({ ...r, color: DONUT_COLORS[i] }));
    if (rest > 0) list.push({ label: "Others", value: rest, color: DONUT_COLORS[3] });
    return { slices: list, donutTotal: rows.reduce((s, r) => s + r.value, 0) };
  }, [byCategory, front]);

  const todaySorted = [...todayItems].sort((a, b) => (a.id < b.id ? 1 : -1));

  // History link for the whole period.
  const [ty, tm] = period.to.split("-").map(Number);
  const historyLink = isRange
    ? `/history?mode=range&start=${period.from}-01&end=${period.to}-${String(daysInMonth(ty, tm)).padStart(2, "0")}`
    : `/history?mode=month&month=${month}`;

  /**
   * toggleActive
   *
   * Counts an expense in totals or leaves it out (a missing "active" counts as true).
   *
   * @param {ExpenseRecord} e - The expense to toggle.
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
      console.error("Toggle failed:", err);
    }
  };

  const searchBox = (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(`${historyLink}${search.trim() ? `&q=${encodeURIComponent(search.trim())}` : ""}`);
      }}
      className="flex h-[56px] min-w-[200px] max-w-[520px] flex-1 items-center gap-2.5 rounded-[20px] bg-card px-4 text-muted-foreground"
    >
      <Search size={20} strokeWidth={1.8} />
      <input
        aria-label="Search expenses"
        placeholder="Search expenses"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
      />
    </form>
  );

  const actions = [
    { label: "Add income", icon: ArrowUp, onClick: openAddIncome },
    { label: "Compare months", icon: Columns3, onClick: () => navigate("/compare") },
    { label: "Pick a date", icon: CalendarDays, onClick: () => setPickerOpen(true) },
    { label: "Ask AI for tips", icon: Sparkles, onClick: () => navigate("/analytics") },
  ];

  const initial = ((currentUser?.displayName || currentUser?.email || "?").trim().charAt(0) || "?").toUpperCase();

  /* ── Sections ── */

  const heading = (
    <div data-fo-glow className="flex flex-col gap-0.5">
      <div className="flex min-w-0 items-center gap-6">
        <h2 className="flex-none text-[28px] font-bold tracking-[-0.5px] text-title md:text-[32px]">
          {isRange ? periodName : month.slice(0, 4) === today.slice(0, 4) ? formatMonth(month, "name") : formatMonth(month)} spending
        </h2>
      </div>
      <span className="flex flex-wrap items-baseline gap-x-3 text-[15px] text-subtitle">
        {cards.length > 1 && (
          <>
            <span className="md:hidden">Swipe cards for each currency</span>
            <span className="hidden md:inline">Click a card behind to switch currency</span>
          </>
        )}
        {!isCurrentMonth && (
          <button
            type="button"
            onClick={() => setPeriod({ from: currentMonth(), to: currentMonth() })}
            className="font-semibold text-link"
          >
            Back to this month
          </button>
        )}
      </span>
    </div>
  );

  // Spending limits for the front currency (only while "Show on Home" is on, and not for a range).
  const limit = limitFor(front, month);
  const monthLimit = !isRange ? limit.month : undefined;
  // Monthly limit of each currency, for the bar on its money card.
  const monthLimits = isRange
    ? {}
    : Object.fromEntries(cards.flatMap((c) => (limitFor(c, month).month ? [[c, limitFor(c, month).month]] : [])));
  const dayLimit = isCurrentMonth ? limit.day : undefined;
  // Safe daily pace: what is left of the monthly limit (before today's spending),
  // spread over the days left including today.
  const daysFromToday = monthDays - uptoDay + 1;
  const pace =
    isCurrentMonth && monthLimit ? (monthLimit - ((spent[front] ?? 0) - (todayTotals[front] ?? 0))) / daysFromToday : null;
  // Three small stats. This month: about today. Another month: about that month. A range: about its months.
  const avgDayTile = {
    label: "Avg / day",
    value: avgPerDay === null ? "–" : <MaskedAmount>{formatMoney(avgPerDay, front)}</MaskedAmount>,
  };
  // Today's tile: with a daily limit, the front currency against it.
  const todayTile = {
    label: "Today",
    value: dayLimit ? (
      <MaskedAmount>{formatMoney(todayTotals[front] ?? 0, front)}</MaskedAmount>
    ) : (
      <MaskedAmount>{formatTotals(todayTotals)}</MaskedAmount>
    ),
    extra: dayLimit ? <TileLimit spent={todayTotals[front] ?? 0} limit={dayLimit} currency={front} /> : undefined,
  };
  // The safe daily pace, as a line of text.
  const paceText =
    pace === null ? undefined : pace <= 0 ? (
      <span className="text-warn">Monthly limit used</span>
    ) : (
      <>
        <MaskedAmount>{formatMoney(pace, front)}</MaskedAmount> a day safe
      </>
    );
  const statTiles: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: string; extra?: React.ReactNode }[] =
    isCurrentMonth
    ? [todayTile, avgDayTile, { label: "Days left", value: String(daysLeft), sub: paceText }]
    : !isRange
    ? [
        avgDayTile,
        { label: "Spent days", value: String(spentDays), sub: `of ${monthDays}` },
        {
          label: "Biggest day",
          value: biggestDay ? <MaskedAmount>{formatMoney(biggestDay[1], front)}</MaskedAmount> : "–",
          sub: biggestDay ? formatDay(biggestDay[0], "short") : undefined,
        },
      ]
    : [
        {
          label: "Avg / month",
          value: avgPerMonth === null ? "–" : <MaskedAmount>{formatMoney(avgPerMonth, front)}</MaskedAmount>,
          sub: avgMonths.length ? `of ${avgMonths.length} ${avgMonths.length === 1 ? "month" : "months"}` : undefined,
        },
        {
          label: "Saved",
          value: savedPct === null ? "–" : savedPct < 0 ? `−${-savedPct}%` : `${savedPct}%`,
          sub: savedPct === null ? undefined : "of income",
          tone: savedPct === null ? "" : savedPct < 0 ? "text-warn" : "text-good",
        },
        { label: "Months", value: String(rangeMonths.length), sub: periodName },
      ];
  const stats = (
    <div className={`grid grid-cols-3 gap-2.5 ${isCurrentMonth ? "md:hidden" : "md:gap-3"}`}>
      {statTiles.map((s) => (
        <div key={s.label} className="xm-host flex min-w-0 flex-col rounded-[18px] bg-card px-3.5 py-3 md:rounded-[22px] md:px-5 md:py-4">
          {FIR_TILES[s.label] && <FirSprays plan={FIR_TILES[s.label]} />}
          <span className="text-xs text-muted-foreground md:text-sm">{s.label}</span>
          <span className={`truncate text-lg font-bold md:text-[22px] ${s.tone ?? ""}`}>{s.value}</span>
          {s.sub && <span className="text-xs font-semibold text-muted-foreground md:text-[13px]">{s.sub}</span>}
          {s.extra}
          {s.label === "Days left" && <SnowCap seed={23} />}
        </div>
      ))}
    </div>
  );

  // PC, this month: the stat tiles are not shown, so today's limit and the safe pace
  // get two tiles of the same look under the money cards. The row is as wide as the
  // card stack above it (a 440px card plus 75px for each card behind it, up to two),
  // so their right edges line up.
  const stackWidth = 440 + (Math.min(Math.max(cards.length, 1), 3) - 1) * 75;
  const limitTiles = isCurrentMonth && (dayLimit || pace !== null) && (
    <div className="hidden grid-cols-2 gap-3 md:grid" style={{ maxWidth: stackWidth }}>
      {dayLimit && (
        <div className="flex min-w-0 flex-col rounded-[22px] bg-card px-5 py-4">
          <span className="text-sm text-muted-foreground">Today</span>
          <span className="truncate text-[22px] font-bold">
            <MaskedAmount>{formatMoney(todayTotals[front] ?? 0, front)}</MaskedAmount>
          </span>
          <TileLimit spent={todayTotals[front] ?? 0} limit={dayLimit} currency={front} />
        </div>
      )}
      {pace !== null && (
        <div className="flex min-w-0 flex-col rounded-[22px] bg-card px-5 py-4">
          <span className="text-sm text-muted-foreground">Safe daily pace</span>
          {pace <= 0 ? (
            <span className="text-[22px] font-bold text-warn">Limit used</span>
          ) : (
            <span className="truncate text-[22px] font-bold">
              <MaskedAmount>{formatMoney(pace, front)}</MaskedAmount>{" "}
              <span className="text-[13px] font-semibold text-muted-foreground">a day</span>
            </span>
          )}
          <span className="text-[13px] font-semibold text-muted-foreground">
            {daysLeft + 1} {daysLeft + 1 === 1 ? "day" : "days"} with today
          </span>
        </div>
      )}
    </div>
  );

  const dailyCard = linePoints.length > 0 && (
    <Card className="flex flex-col gap-2.5 p-5 md:px-7 md:py-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-base text-muted-foreground">{isRange ? "Monthly spending" : "Daily spending"}</span>
          <span className="whitespace-nowrap text-[24px] font-bold md:text-[28px]">
            {isRange ? (
              avgPerMonth === null ? "–" : <MaskedAmount>{formatMoney(avgPerMonth, front)}</MaskedAmount>
            ) : avgPerDay === null ? (
              "–"
            ) : (
              <MaskedAmount>{formatMoney(avgPerDay, front)}</MaskedAmount>
            )}{" "}
            <span className="text-base font-semibold text-muted-foreground">{isRange ? "a month" : "a day"}</span>
          </span>
        </div>
        {compare && !isRange && (
          <span className={`text-[15px] font-bold sm:text-right md:text-lg ${compare.worse ? "text-warn" : "text-good"}`}>
            {compare.text}
          </span>
        )}
      </div>
      <LineChart
        points={linePoints}
        height={200}
        defaultIndex={linePoints.length - 1}
        labelEvery={isRange ? (linePoints.length > 7 ? 2 : 1) : linePoints.length > 12 ? 5 : 1}
        overlay={(pts) => <ForestChartPals pts={pts} />}
      />
    </Card>
  );

  const categoryCard = (
    <Card className="flex flex-col gap-4 p-5 md:px-8 md:py-7" fir={FIR_BY_CATEGORY}>
      <div className="flex items-center gap-2">
        <h2 className="text-[21px] font-bold md:text-[28px]">By category</h2>
      </div>
      {/* New Year (phone): a big sparkle in the free space each side of the donut. */}
      {slices.length > 0 && <NySpark size={58} seed={43} className="absolute left-3 top-[86px] sm:hidden" />}
      {slices.length > 0 && <NySpark size={52} seed={47} tone="pink" className="absolute right-3 top-[70px] sm:hidden" />}
      {slices.length === 0 ? (
        <p className="py-6 text-center text-[15px] text-muted-foreground">
          No {currencySymbol(front)} spending in {formatMonth(month, "name")}.
        </p>
      ) : (
        <div className="flex flex-col-reverse items-center gap-5 sm:flex-row sm:justify-between sm:gap-4">
          <ul className="flex w-full min-w-0 flex-1 flex-col gap-3">
            {slices.map((s) => {
              const row = (
                <>
                  <span className="h-[18px] w-[18px] flex-none rounded-full" style={{ background: s.color }} />
                  <span className="min-w-0 flex-1 truncate text-base font-semibold">{s.label}</span>
                  <MaskedAmount className="text-base font-bold">{formatMoney(s.value, front)}</MaskedAmount>
                </>
              );
              // "Others" groups the smaller categories (and the Others category), so it has no page.
              return (
                <li key={s.label}>
                  {s.label === "Others" ? (
                    <div className="flex items-center gap-3">{row}</div>
                  ) : (
                    <Link
                      to={spendingPath(s.label, { from: period.from, to: period.to, cur: front })}
                      aria-label={`${s.label} spending`}
                      className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-0.5 transition-colors hover:bg-panel"
                    >
                      {row}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="hidden sm:block">
            <Donut slices={slices} size={196} />
          </div>
          <div className="sm:hidden">
            <Donut slices={slices} size={168} />
          </div>
        </div>
      )}
      {donutTotal > 0 && (
        <span className="flex items-center gap-3 text-sm text-muted-foreground">
          <span>
            Total <MaskedAmount>{formatMoney(donutTotal, front)}</MaskedAmount> in {currencySymbol(front)}
          </span>
          {/* New Year (PC): a small sparkle right of "Total". */}
          <NySpark size={46} seed={53} className="-my-4 hidden md:block" />
        </span>
      )}
      <CategoryDeco />
      {/* Forest: a vine hanging from the top-right corner (owner, 2026-12-29). */}
      <ForestVine />
    </Card>
  );

  const topTitles = <TopTitles expenses={expenses} currency={front} from={period.from} to={period.to} />;

  const todayCard = (
    <Card className="flex flex-col px-4 pb-2 pt-4 md:px-7 md:pb-4 md:pt-6">
      <div className="flex items-baseline justify-between pb-2">
        <h2 className="text-[21px] font-bold md:text-[28px]">Today, {formatDay(today, "short")}</h2>
        <Link to={`/history?mode=day&date=${today}`} className="text-[15px] font-semibold text-link">
          All
        </Link>
      </div>
      {todaySorted.length === 0 ? (
        <div className="relative flex flex-col items-center gap-2 py-6 text-center">
          {/* New Year: a sparkle each side of the empty message. */}
          <NySpark size={56} seed={61} className="absolute left-1 top-1/2 -translate-y-1/2 md:left-[10%]" />
          <NySpark size={48} seed={67} className="absolute right-1 top-2 md:right-[12%]" />
          <ForestAnimal name="frog" inline />
          <p className="text-[15px] text-muted-foreground">Nothing logged today.</p>
          <button type="button" onClick={() => openAddExpense(today)} className="text-[15px] font-semibold text-link">
            Add expense
          </button>
        </div>
      ) : (
        <ul>
          {todaySorted.map((e) => {
            const off = e.active === false;
            return (
              <li
                key={e.id}
                className="flex h-[58px] items-center gap-3 border-t border-border md:h-[62px] md:gap-3.5"
              >
                <button
                  type="button"
                  onClick={() => openEditExpense(e)}
                  aria-label={`Edit ${e.name}`}
                  className={`flex min-w-0 flex-1 items-center gap-3 text-left md:pointer-events-none md:gap-3.5 ${off ? "opacity-45" : ""}`}
                >
                  <CategoryIcon category={e.category} size={40} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="hidden text-sm text-muted-foreground md:block">{e.category}</span>
                    <span className="truncate text-base font-bold md:text-[19px]">{e.name}</span>
                    {off && <span className="text-xs font-bold text-muted-foreground">Not counted</span>}
                  </span>
                  <MaskedAmount className="text-right text-base font-bold md:w-[110px] md:text-[19px]">
                    {formatMoney(Number(e.amount), currencyCode(e.currency))}
                  </MaskedAmount>
                </button>
                <div className="hidden gap-2 md:flex">
                  <Tip label="Edit">
                    <button
                      type="button"
                      aria-label={`Edit ${e.name}`}
                      onClick={() => openEditExpense(e)}
                      data-frost
                className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-foreground"
                    >
                      <Pencil size={17} strokeWidth={1.8} />
                    </button>
                  </Tip>
                  <Tip label={off ? "Count in totals" : "Don't count in totals"}>
                    <button
                      type="button"
                      aria-label={off ? `Count ${e.name} in totals` : `Don't count ${e.name} in totals`}
                      onClick={() => toggleActive(e)}
                      data-frost
                className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-foreground"
                    >
                      {off ? <CirclePlus size={18} strokeWidth={1.8} /> : <CircleMinus size={18} strokeWidth={1.8} />}
                    </button>
                  </Tip>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <SnowCap seed={37} />
      {/* New Year: hills with small firs along the bottom (behind the rows). */}
      <NyHills firs={todaySorted.length === 0} />
    </Card>
  );

  // Another month or a range: its biggest expenses (front currency) instead of today's.
  const biggestCard = (
    <Card className="flex flex-col px-4 pb-2 pt-4 md:px-7 md:pb-4 md:pt-6">
      <div className="flex items-baseline justify-between gap-3 pb-2">
        <h2 className="min-w-0 text-[21px] font-bold md:text-[28px]">Biggest in {periodName}</h2>
        <Link to={historyLink} className="flex-none text-[15px] font-semibold text-link">
          All
        </Link>
      </div>
      {biggest.length === 0 ? (
        <p className="py-6 text-center text-[15px] text-muted-foreground">
          No spending in {currencySymbol(front)} in {periodName}.
        </p>
      ) : (
        <ul>
          {biggest.map((e) => (
            <li key={`${e.date}/${e.id}`} className="border-t border-border">
              <button
                type="button"
                onClick={() => openEditExpense(e)}
                aria-label={`Edit ${e.name}`}
                className="flex h-[58px] w-full items-center gap-3 text-left md:h-[62px] md:gap-3.5"
              >
                <CategoryIcon category={e.category} size={40} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-base font-bold md:text-[19px]">{e.name}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {formatDay(e.date, "short")} · {e.category}
                  </span>
                </span>
                <MaskedAmount className="text-right text-base font-bold md:text-[19px]">
                  {formatMoney(Number(e.amount), currencyCode(e.currency))}
                </MaskedAmount>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
  const listCard = isCurrentMonth ? todayCard : biggestCard;


  return (
    <>
      <TopBar
        title="Dashboard"
        webLeft={searchBox}
        controls={<PeriodButton value={period} onChange={setPeriod} className="hidden h-[56px] rounded-[20px] md:flex" />}
        hideTitleOnPhone
        phoneLeading={
          <>
            <Link
              to="/settings"
              aria-label="Your account"
              className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-avatar font-bold text-avatar-foreground"
            >
              {initial}
            </Link>
            <PeriodButton value={period} onChange={setPeriod} onShift={shiftPeriod} className="h-11 rounded-2xl" />
          </>
        }
      />

      {/* New Year: the greeting on the painted sky (nothing in other themes). */}
      <NyHero />

      {error && <div className="rounded-2xl bg-warn/10 px-4 py-3 text-sm font-medium text-warn">{error}</div>}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-[1.08fr_1fr]" aria-busy="true" aria-label="Loading">
          <div className="flex flex-col gap-5">
            <div className="h-10 w-64 animate-pulse rounded-2xl bg-card" />
            <div className="h-[224px] max-w-[440px] animate-pulse rounded-[30px] bg-card md:h-[252px]" />
            <div className="h-[280px] animate-pulse rounded-[32px] bg-card" />
          </div>
          <div className="flex flex-col gap-6">
            <div className="h-[300px] animate-pulse rounded-[32px] bg-card" />
            <div className="h-[260px] animate-pulse rounded-[32px] bg-card" />
          </div>
        </div>
      ) : (
        <>
          {/* Phone order: cards → stats → Today (or Biggest) → donut → chart */}
          <div className="flex flex-col gap-3.5 md:hidden">
            {heading}
            <CurrencyCards
              currencies={cards}
              front={front}
              onFrontChange={setFront}
              spent={spent}
              income={income}
              periodLabel={periodLabel}
              monthLimits={monthLimits}
              onLimitClick={() => setLimitsOpen(true)}
            />
            {stats}
            {listCard}
            {categoryCard}
            {topTitles}
            {dailyCard}
          </div>

          {/* Web: two columns */}
          <div className="hidden gap-6 md:grid lg:grid-cols-[1.08fr_1fr]">
            <div className="flex min-w-0 flex-col gap-5">
              {heading}
              <CurrencyCards
                currencies={cards}
                front={front}
                onFrontChange={setFront}
                spent={spent}
                income={income}
                periodLabel={periodLabel}
                monthLimits={monthLimits}
                onLimitClick={() => setLimitsOpen(true)}
              />
              {limitTiles}
              <div className="flex gap-3">
                {actions.map((a) => (
                  <Tip key={a.label} label={a.label}>
                    <button
                      type="button"
                      aria-label={a.label}
                      onClick={a.onClick}
                      className="flex h-[58px] w-[58px] items-center justify-center rounded-[20px] bg-card text-foreground transition-colors hover:bg-card/70"
                    >
                      <a.icon size={22} strokeWidth={1.8} />
                    </button>
                  </Tip>
                ))}
              </div>
              {!isCurrentMonth && stats}
              {dailyCard}
            </div>
            <div className="flex min-w-0 flex-col gap-6">
              {categoryCard}
              {topTitles}
              {listCard}
            </div>
          </div>
        </>
      )}

      <LimitsSheet open={limitsOpen} initialMonth={month} onClose={() => setLimitsOpen(false)} />

      <DatePicker
        open={pickerOpen}
        value={today}
        onClose={() => setPickerOpen(false)}
        onConfirm={(d) => {
          setPickerOpen(false);
          navigate(`/history?mode=day&date=${d}`);
        }}
      />
    </>
  );
};

export default Dashboard;
