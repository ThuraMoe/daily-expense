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
} from "firebase/database";
import type { User } from "firebase/auth";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUp, CalendarDays, Check, Columns3, Pencil, Search, Sparkles, Undo2 } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { usePanels, type ExpenseRecord } from "@/context/PanelContext";
import { app } from "@/firebaseConfig";
import TopBar from "@/layout/TopBar";
import MonthButton from "@/components/MonthButton";
import MaskedAmount from "@/components/MaskedAmount";
import CategoryIcon from "@/components/CategoryIcon";
import DatePicker from "@/components/DatePicker";
import LineChart, { type LinePoint } from "@/components/charts/LineChart";
import Donut, { type DonutSlice } from "@/components/charts/Donut";
import CurrencyCards from "./CurrencyCards";
import {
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
  previousMonthSameDays,
  todayKey,
} from "@/utils/period";

/** Donut colors for the top 3 categories and "Others". */
const DONUT_COLORS = ["var(--chart-violet)", "var(--link)", "#c9a400", "var(--warn)"];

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
 * White rounded card used on the dashboard.
 */
const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <section className={`rounded-[28px] bg-card md:rounded-[32px] ${className}`}>{children}</section>
);

/**
 * Dashboard
 *
 * Home page for one month: the money card stack (one card per currency), quick
 * buttons, daily spending line chart with a comparison to the same days of the
 * previous month, "By category" donut (top 3 + Others) and today's expenses.
 * Charts follow the currency on the front card. Data updates live.
 *
 * Firebase: month query on /daily-expenses (orderByKey, YYYY-MM-01..99), today's
 * day node, /income/{YYYY-MM}, and the previous month's same days.
 *
 * @returns {JSX.Element} The dashboard page.
 */
const Dashboard = () => {
  const { currentUser } = useAuth() as unknown as { currentUser: User | null };
  const { openAddExpense, openAddIncome, openEditExpense } = usePanels();
  const navigate = useNavigate();

  const [month, setMonth] = useState(currentMonth);
  const [front, setFront] = useState("$");
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [todayItems, setTodayItems] = useState<ExpenseRecord[]>([]);
  const [income, setIncome] = useState<CurrencyTotals>(() => sumByCurrency([]));
  const [prevTotals, setPrevTotals] = useState<CurrencyTotals | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");

  const today = todayKey();
  const isCurrentMonth = month === currentMonth();
  const [y, m] = month.split("-").map(Number);
  const monthDays = daysInMonth(y, m);
  const uptoDay = isCurrentMonth ? Number(today.slice(8)) : monthDays;

  // Month expenses (live).
  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    const q = query(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses`),
      orderByKey(),
      startAt(`${month}-01`),
      endAt(`${month}-99`)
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
  }, [currentUser, month]);

  // Today's expenses (live), shown whatever month is selected.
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

  // Income for the month (live, so a new income shows at once).
  useEffect(() => {
    if (!currentUser) return;
    return onValue(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/income/${month}`),
      (snap) => {
        const records: { amount: number; currency: string }[] = [];
        snap.forEach((child) => {
          const v = child.val() as { amount?: number; currency?: string };
          records.push({ amount: Number(v.amount ?? 0), currency: v.currency ?? "$" });
        });
        setIncome(sumByCurrency(records));
      },
      (err) => console.error("Income failed:", err)
    );
  }, [currentUser, month]);

  // Same days of the previous month, for "x% more/less than Nov 1 – 22".
  const prev = useMemo(() => previousMonthSameDays(month, uptoDay), [month, uptoDay]);
  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    setPrevTotals(null);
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
  }, [currentUser, prev.start, prev.end]);

  const spent = useMemo(() => sumByCurrency(expenses), [expenses]);
  const byCategory = useMemo(() => sumByCategoryAndCurrency(expenses), [expenses]);
  const todayTotals = useMemo(() => sumByCurrency(todayItems), [todayItems]);

  const monthShort = formatMonth(month, "short").split(" ")[0];
  const periodLabel = isCurrentMonth ? `${monthShort} 1 – ${uptoDay}` : formatMonth(month, "short");
  const prevShort = formatMonth(prev.month, "short").split(" ")[0];
  const prevLabel = isCurrentMonth ? `${prevShort} 1 – ${prev.endDay}` : formatMonth(prev.month, "name");

  const avgDays = daysForAverage({ mode: "monthly", month });
  const avgPerDay = avgDays ? spent[front] / avgDays : null;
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

  // Line chart: one point per day up to today (whole month for past months).
  const linePoints: LinePoint[] = useMemo(() => {
    const perDay: Record<string, number> = {};
    for (const e of expenses) {
      if (e.active === false || (e.currency || "$") !== front) continue;
      perDay[e.date] = (perDay[e.date] ?? 0) + Number(e.amount);
    }
    const count = month > currentMonth() ? 0 : uptoDay;
    return Array.from({ length: count }, (_, i) => {
      const key = `${month}-${String(i + 1).padStart(2, "0")}`;
      const v = perDay[key] ?? 0;
      return { label: String(i + 1), value: v, tip: `${formatMoney(v, front)} · ${formatDay(key, "short")}` };
    });
  }, [expenses, front, month, uptoDay]);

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

  /**
   * toggleActive
   *
   * Counts an expense in totals or leaves it out (a missing "active" counts as true).
   *
   * @param {ExpenseRecord} e - The expense to toggle.
   */
  const toggleActive = async (e: ExpenseRecord) => {
    if (!currentUser) return;
    try {
      await update(ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses/${e.date}/${e.id}`), {
        active: e.active === false,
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
        navigate(`/history?mode=month&month=${month}${search.trim() ? `&q=${encodeURIComponent(search.trim())}` : ""}`);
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
    <div className="flex flex-col gap-0.5">
      <h2 className="text-[28px] font-bold tracking-[-0.5px] md:text-[32px]">{formatMonth(month, "name")} spending</h2>
      <span className="text-[15px] text-muted-foreground">
        <span className="md:hidden">Swipe cards for each currency</span>
        <span className="hidden md:inline">Click a card behind to switch currency</span>
      </span>
    </div>
  );

  const stats = (
    <div className="grid grid-cols-3 gap-2.5 md:hidden">
      {[
        { label: "Today", value: <MaskedAmount>{formatTotals(todayTotals)}</MaskedAmount> },
        {
          label: "Avg / day",
          value: avgPerDay === null ? "–" : <MaskedAmount>{formatMoney(avgPerDay, front)}</MaskedAmount>,
        },
        { label: "Days left", value: String(daysLeft) },
      ].map((s) => (
        <div key={s.label} className="flex min-w-0 flex-col rounded-[18px] bg-card px-3.5 py-3">
          <span className="text-xs text-muted-foreground">{s.label}</span>
          <span className="truncate text-lg font-bold">{s.value}</span>
        </div>
      ))}
    </div>
  );

  const dailyCard = linePoints.length > 0 && (
    <Card className="flex flex-col gap-2.5 p-5 md:px-7 md:py-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-base text-muted-foreground">Daily spending</span>
          <span className="whitespace-nowrap text-[24px] font-bold md:text-[28px]">
            {avgPerDay === null ? "–" : <MaskedAmount>{formatMoney(avgPerDay, front)}</MaskedAmount>}{" "}
            <span className="text-base font-semibold text-muted-foreground">a day</span>
          </span>
        </div>
        {compare && (
          <span className={`text-[15px] font-bold sm:text-right md:text-lg ${compare.worse ? "text-warn" : "text-good"}`}>
            {compare.text}
          </span>
        )}
      </div>
      <LineChart
        points={linePoints}
        height={200}
        defaultIndex={linePoints.length - 1}
        labelEvery={linePoints.length > 12 ? 5 : 1}
      />
    </Card>
  );

  const categoryCard = (
    <Card className="flex flex-col gap-4 p-5 md:px-8 md:py-7">
      <h2 className="text-[21px] font-bold md:text-[28px]">By category</h2>
      {slices.length === 0 ? (
        <p className="py-6 text-center text-[15px] text-muted-foreground">
          No {front} spending in {formatMonth(month, "name")}.
        </p>
      ) : (
        <div className="flex flex-col-reverse items-center gap-5 sm:flex-row sm:justify-between sm:gap-4">
          <ul className="flex w-full min-w-0 flex-1 flex-col gap-3">
            {slices.map((s) => (
              <li key={s.label} className="flex items-center gap-3">
                <span className="h-[18px] w-[18px] flex-none rounded-full" style={{ background: s.color }} />
                <span className="min-w-0 flex-1 truncate text-base font-semibold">{s.label}</span>
                <MaskedAmount className="text-base font-bold">{formatMoney(s.value, front)}</MaskedAmount>
              </li>
            ))}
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
        <span className="text-sm text-muted-foreground">
          Total <MaskedAmount>{formatMoney(donutTotal, front)}</MaskedAmount> in {front}
        </span>
      )}
    </Card>
  );

  const todayCard = (
    <Card className="flex flex-col px-4 pb-2 pt-4 md:px-7 md:pb-4 md:pt-6">
      <div className="flex items-baseline justify-between pb-2">
        <h2 className="text-[21px] font-bold md:text-[28px]">Today, {formatDay(today, "short")}</h2>
        <Link to={`/history?mode=day&date=${today}`} className="text-[15px] font-semibold text-link">
          All
        </Link>
      </div>
      {todaySorted.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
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
                    {formatMoney(Number(e.amount), e.currency || "$")}
                  </MaskedAmount>
                </button>
                <div className="hidden gap-2 md:flex">
                  <button
                    type="button"
                    aria-label={`Edit ${e.name}`}
                    title="Edit"
                    onClick={() => openEditExpense(e)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-foreground"
                  >
                    <Pencil size={17} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    aria-label={off ? `Count ${e.name} in totals` : `Leave ${e.name} out of totals`}
                    title={off ? "Count in totals" : "Leave out of totals"}
                    onClick={() => toggleActive(e)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-foreground"
                  >
                    {off ? <Undo2 size={17} strokeWidth={1.8} /> : <Check size={17} strokeWidth={1.8} />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );

  return (
    <>
      <TopBar
        title="Dashboard"
        webLeft={searchBox}
        controls={<MonthButton value={month} onChange={setMonth} className="hidden h-[56px] rounded-[20px] md:flex" />}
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
            <MonthButton value={month} onChange={setMonth} className="h-11 rounded-2xl" />
          </>
        }
      />

      {error && <div className="rounded-2xl bg-warn/10 px-4 py-3 text-sm font-medium text-warn">{error}</div>}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-[1.08fr_1fr]" aria-busy="true" aria-label="Loading">
          <div className="flex flex-col gap-5">
            <div className="h-10 w-64 animate-pulse rounded-2xl bg-card" />
            <div className="h-[196px] max-w-[440px] animate-pulse rounded-[30px] bg-card md:h-[232px]" />
            <div className="h-[280px] animate-pulse rounded-[32px] bg-card" />
          </div>
          <div className="flex flex-col gap-6">
            <div className="h-[300px] animate-pulse rounded-[32px] bg-card" />
            <div className="h-[260px] animate-pulse rounded-[32px] bg-card" />
          </div>
        </div>
      ) : (
        <>
          {/* Phone order: cards → stats → Today → donut → daily */}
          <div className="flex flex-col gap-3.5 md:hidden">
            {heading}
            <CurrencyCards front={front} onFrontChange={setFront} spent={spent} income={income} periodLabel={periodLabel} />
            {stats}
            {todayCard}
            {categoryCard}
            {dailyCard}
          </div>

          {/* Web: two columns */}
          <div className="hidden gap-6 md:grid lg:grid-cols-[1.08fr_1fr]">
            <div className="flex min-w-0 flex-col gap-5">
              {heading}
              <CurrencyCards front={front} onFrontChange={setFront} spent={spent} income={income} periodLabel={periodLabel} />
              <div className="flex gap-3">
                {actions.map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    aria-label={a.label}
                    title={a.label}
                    onClick={a.onClick}
                    className="flex h-[58px] w-[58px] items-center justify-center rounded-[20px] bg-card text-foreground transition-colors hover:bg-card/70"
                  >
                    <a.icon size={22} strokeWidth={1.8} />
                  </button>
                ))}
              </div>
              {dailyCard}
            </div>
            <div className="flex min-w-0 flex-col gap-6">
              {categoryCard}
              {todayCard}
            </div>
          </div>
        </>
      )}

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
