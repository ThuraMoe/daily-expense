import { useEffect, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import {
  get,
  getDatabase,
  orderByKey,
  query,
  ref,
  startAt,
  endAt,
} from "firebase/database";
import type { User } from "firebase/auth";
import { Plus, X } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { app } from "@/firebaseConfig";
import TopBar from "@/layout/TopBar";
import MaskedAmount from "@/components/MaskedAmount";
import CategoryIcon from "@/components/CategoryIcon";
import MonthPicker from "@/components/DateFilter/MonthPicker";
import { formatMonth, todayKey } from "@/utils/period";
import {
  compareTotals,
  emptyTotals,
  formatMoney,
  orderedCurrencies,
  sumByCategoryAndCurrency,
  sumByCurrency,
  type CurrencyTotals,
} from "@/utils/money";

/** Most months the user can compare at once. */
const MAX_MONTHS = 6;

/** Colors for earlier months, oldest first; the latest month is always blue. */
const MONTH_COLORS = ["#c9a400", "#7a00d9", "#0f7a3d", "#e0457b", "#0891b2"];

interface ExpenseRecord {
  amount: number | string;
  currency?: string;
  category: string;
  active?: boolean;
}

interface IncomeRecord {
  amount?: number | string;
  currency?: string;
}

interface MonthData {
  income: CurrencyTotals;
  spent: CurrencyTotals;
  byCategory: Record<string, CurrencyTotals>;
}

/**
 * toMonthStr
 *
 * Builds a YYYY-MM string from a Date using local time.
 *
 * @param {Date} date - Any date inside the wanted month.
 * @returns {string} YYYY-MM string.
 */
function toMonthStr(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * buildDefaultMonths
 *
 * Returns last month and this month, oldest first.
 *
 * @returns {string[]} Two YYYY-MM strings.
 */
function buildDefaultMonths(): string[] {
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return [toMonthStr(lastMonth), toMonthStr(now)];
}

/**
 * fetchMonthData
 *
 * Reads one month's income and expenses from Firebase and totals them.
 * Only active records are counted; every currency is totalled on its own.
 *
 * @param {ReturnType<typeof getDatabase>} db - Firebase database instance.
 * @param {string} uid - Authenticated user ID.
 * @param {string} month - YYYY-MM string.
 * @returns {Promise<MonthData>} Income, spending, and spending per category, per currency.
 */
async function fetchMonthData(
  db: ReturnType<typeof getDatabase>,
  uid: string,
  month: string
): Promise<MonthData> {
  const expenseQuery = query(
    ref(db, `expenses/users/${uid}/daily-expenses`),
    orderByKey(),
    startAt(`${month}-01`),
    endAt(`${month}-99`)
  );

  const [expenseSnap, incomeSnap] = await Promise.all([
    get(expenseQuery),
    get(ref(db, `expenses/users/${uid}/income/${month}`)),
  ]);

  const days = (expenseSnap.val() ?? {}) as Record<string, Record<string, ExpenseRecord>>;
  const expenses = Object.values(days).flatMap((day) => Object.values(day ?? {}));
  const incomeRecords = Object.values(
    (incomeSnap.val() ?? {}) as Record<string, IncomeRecord>
  );

  const income = sumByCurrency(incomeRecords);
  const spent = sumByCurrency(expenses);
  const byCategory = sumByCategoryAndCurrency(expenses);

  return { income, spent, byCategory };
}

/**
 * usedCurrencies
 *
 * Lists the currencies that have an amount in any of the given totals, in display order.
 *
 * @param {CurrencyTotals[]} list - Totals for each month in a row.
 * @returns {string[]} Currency symbols used in the row.
 */
function usedCurrencies(list: CurrencyTotals[]): string[] {
  const merged = emptyTotals();
  for (const t of list) for (const [c, n] of Object.entries(t)) merged[c] = (merged[c] ?? 0) + Math.abs(n);
  return orderedCurrencies(merged).filter((c) => merged[c] >= 0.005);
}

/**
 * subtractTotals
 *
 * Income minus spending, per currency.
 *
 * @param {CurrencyTotals} a - Income totals.
 * @param {CurrencyTotals} b - Spending totals.
 * @returns {CurrencyTotals} Money left per currency.
 */
function subtractTotals(a: CurrencyTotals, b: CurrencyTotals): CurrencyTotals {
  const out = emptyTotals();
  for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) out[c] = (a[c] ?? 0) - (b[c] ?? 0);
  return out;
}

/**
 * monthColor
 *
 * Color dot / bar for a month column: the latest month is blue, earlier ones
 * take the other colors in order.
 *
 * @param {number} index - Column index (0 = oldest).
 * @param {number} count - Number of columns.
 * @returns {string} A CSS color.
 */
function monthColor(index: number, count: number): string {
  if (index === count - 1) return "var(--link)";
  return MONTH_COLORS[(count - 1 - index - 1) % MONTH_COLORS.length];
}

/**
 * Delta
 *
 * Change from the month before for one currency: "↑ $12" in warn color when
 * spending went up, "↓ $12" in green when it went down. Nothing when unchanged.
 *
 * @param {number} diff - This month minus the month before.
 * @param {string} currency - Currency of the amounts.
 */
const Delta = ({ diff, currency }: { diff: number; currency: string }) => {
  if (Math.abs(diff) < 0.005) return <span className="w-[64px] flex-none" />;
  const up = diff > 0;
  return (
    <MaskedAmount className={`w-[64px] flex-none whitespace-nowrap text-[13px] font-bold ${up ? "text-warn" : "text-good"}`}>
      {up ? "↑" : "↓"} {formatMoney(Math.abs(diff), currency)}
    </MaskedAmount>
  );
};

/**
 * TotalsLines
 *
 * Shows totals one currency per line (only currencies with an amount), or "–".
 *
 * @param {CurrencyTotals} totals - Amount per currency.
 * @param {string} className - Classes for each line.
 */
const TotalsLines = ({ totals, className = "" }: { totals: CurrencyTotals; className?: string }) => {
  const used = orderedCurrencies(totals).filter((c) => Math.abs(totals[c]) >= 0.005);
  if (used.length === 0) return <span className={className}>–</span>;
  return (
    <span className="flex flex-col items-end">
      {used.map((c) => (
        <MaskedAmount key={c} className={`whitespace-nowrap ${className}`}>
          {totals[c] < 0 ? `−${formatMoney(-totals[c], c)}` : formatMoney(totals[c], c)}
        </MaskedAmount>
      ))}
    </span>
  );
};

/**
 * Compare
 *
 * Month-by-month comparison page. The user picks up to six months (chips with
 * "Add month") and sees one card per month (income, spent, a spent-of-income
 * bar and money left; the latest month in blue), then spending per category
 * with one bar per month and an arrow for the change from the month before.
 * Currencies are never added together: each currency gets its own line.
 *
 * @returns {JSX.Element} The compare page.
 */
const Compare = () => {
  const { currentUser } = useAuth() as unknown as { currentUser: User | null };

  const [months, setMonths] = useState<string[]>(buildDefaultMonths);
  const [data, setData] = useState<Record<string, MonthData>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (!currentUser) return;

    // Ignore results from an older request if the months change mid-fetch.
    let cancelled = false;
    setLoading(true);
    setError(null);

    const db = getDatabase(app);
    Promise.all(months.map((m) => fetchMonthData(db, currentUser.uid, m)))
      .then((results) => {
        if (cancelled) return;
        const next: Record<string, MonthData> = {};
        months.forEach((m, i) => {
          next[m] = results[i];
        });
        setData(next);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Compare fetch failed:", err);
        setError("Failed to load data. Please try again.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser, months]);

  // Adds a month, keeping the list sorted oldest first and free of duplicates.
  const addMonth = (month: string) => {
    setPickerOpen(false);
    if (months.includes(month) || months.length >= MAX_MONTHS) return;
    setMonths([...months, month].sort());
  };

  // Removes a month, but always keeps at least one.
  const removeMonth = (month: string) => {
    if (months.length <= 1) return;
    setMonths(months.filter((m) => m !== month));
  };

  const columns = months.map(
    (m) => data[m] ?? { income: emptyTotals(), spent: emptyTotals(), byCategory: {} }
  );
  const lefts = columns.map((c) => subtractTotals(c.income, c.spent));
  const thisMonth = todayKey().slice(0, 7);

  // Categories with spending in any selected month, biggest total first
  // ("$" first, then "៛", then "Ks"; currencies are never added together).
  const categoryTotals: Record<string, CurrencyTotals> = {};
  for (const col of columns) {
    for (const [cat, totals] of Object.entries(col.byCategory)) {
      const sum = (categoryTotals[cat] ??= emptyTotals());
      for (const [c, n] of Object.entries(totals)) sum[c] = (sum[c] ?? 0) + n;
    }
  }
  const categories = Object.keys(categoryTotals).sort((a, b) =>
    compareTotals(categoryTotals[a], categoryTotals[b])
  );

  // One line per (category, currency) pair; bars are scaled per currency.
  const catLines = categories.flatMap((cat) =>
    usedCurrencies(columns.map((c) => c.byCategory[cat] ?? emptyTotals())).map((currency, i) => ({
      cat,
      currency,
      first: i === 0,
      values: columns.map((c) => c.byCategory[cat]?.[currency] ?? 0),
    }))
  );
  const maxByCurrency: Record<string, number> = {};
  for (const line of catLines) {
    maxByCurrency[line.currency] = Math.max(maxByCurrency[line.currency] ?? 0, ...line.values);
  }

  const hasData = usedCurrencies([...columns.map((c) => c.income), ...columns.map((c) => c.spent)]).length > 0;
  const atMax = months.length >= MAX_MONTHS;

  const chips = (
    <div className="flex flex-wrap items-center gap-2.5">
      {months.map((m, i) => (
        <span
          key={m}
          className="flex h-[46px] items-center gap-2 rounded-full bg-card pl-4 pr-2 text-base font-semibold"
        >
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: monthColor(i, months.length) }} />
          {formatMonth(m)}
          <button
            type="button"
            aria-label={`Remove ${formatMonth(m)}`}
            onClick={() => removeMonth(m)}
            disabled={months.length <= 1}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-panel disabled:opacity-40"
          >
            <X size={14} strokeWidth={2.2} />
          </button>
        </span>
      ))}
      <Popover.Root open={pickerOpen} onOpenChange={setPickerOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            disabled={atMax}
            title={atMax ? `Up to ${MAX_MONTHS} months` : undefined}
            className="flex h-[46px] items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-foreground px-[18px] text-base font-semibold disabled:opacity-40"
          >
            <Plus size={16} strokeWidth={2.2} />
            Add month
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={8}
            className="z-50 w-[300px] rounded-[26px] bg-card p-4 text-foreground shadow-panel"
          >
            <MonthPicker selected="" onSelect={addMonth} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );

  const monthCards = (
    <div
      className="scrollbar-none -mx-4 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 sm:-mx-[18px] sm:scroll-px-[18px] sm:px-[18px] md:mx-0 md:grid md:gap-4 md:overflow-visible md:px-0"
      style={{ gridTemplateColumns: `repeat(${Math.min(months.length, 3)}, minmax(0, 1fr))` }}
    >
      {months.map((m, i) => {
        const col = columns[i];
        const latest = i === months.length - 1;
        // The bar shows spent as a share of income, in the first currency that has income.
        const barCurrency = orderedCurrencies(col.income).find((c) => col.income[c] > 0);
        const pct = barCurrency ? Math.min(100, Math.round((col.spent[barCurrency] / col.income[barCurrency]) * 100)) : 0;
        return (
          <div
            key={m}
            className={`flex w-[78%] max-w-[320px] flex-none snap-start flex-col gap-3 rounded-[28px] px-[22px] py-5 md:w-auto md:max-w-none md:rounded-[30px] md:px-[26px] md:py-[22px] ${
              latest ? "bg-money text-white" : "bg-card text-foreground"
            }`}
          >
            <span className="text-lg font-bold">
              {formatMonth(m)}
              {m === thisMonth ? " (so far)" : ""}
            </span>
            <div className="flex items-start justify-between gap-3 text-[15px]">
              <span className="opacity-80">Income</span>
              <TotalsLines totals={col.income} className="font-bold" />
            </div>
            <div className="flex items-start justify-between gap-3 text-[15px]">
              <span className="opacity-80">Spent</span>
              <TotalsLines totals={col.spent} className="font-bold" />
            </div>
            <div
              className={`h-2 rounded-full ${latest ? "bg-white/25" : "bg-panel"}`}
              role="img"
              aria-label={barCurrency ? `Spent ${pct}% of ${barCurrency} income` : "No income"}
            >
              <div
                className={`h-full rounded-full ${latest ? "bg-white" : "bg-inverse"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="whitespace-nowrap pt-2 text-[15px] opacity-80">Money left</span>
              <TotalsLines totals={lefts[i]} className="text-[26px] font-bold leading-tight md:text-[28px]" />
            </div>
          </div>
        );
      })}
    </div>
  );

  const categoryCard = (
    <section className="rounded-[28px] bg-card px-4 py-5 md:rounded-[32px] md:px-[30px] md:py-[22px]">
      <div className="mb-2 flex flex-col gap-0.5 md:flex-row md:items-baseline md:justify-between">
        <h2 className="text-[21px] font-bold md:text-2xl">By category</h2>
        <span className="text-sm text-muted-foreground">Arrow shows change from the month before</span>
      </div>
      {catLines.length === 0 ? (
        <p className="py-8 text-center text-[15px] text-muted-foreground">No spending in these months.</p>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <div
            className="grid items-center"
            style={{
              gridTemplateColumns: `minmax(150px, 200px) repeat(${months.length}, minmax(170px, 1fr))`,
            }}
          >
            {catLines.map((line) => (
              <div key={`${line.cat}-${line.currency}`} className="contents">
                <span
                  className={`sticky left-0 z-10 flex h-[58px] items-center gap-2.5 bg-card text-base font-semibold ${
                    line.first ? "border-t border-border" : ""
                  }`}
                >
                  {line.first ? (
                    <>
                      <CategoryIcon category={line.cat} size={34} />
                      <span className="truncate">{line.cat}</span>
                    </>
                  ) : (
                    <span className="pl-[44px] text-sm text-muted-foreground">in {line.currency}</span>
                  )}
                </span>
                {line.values.map((v, i) => (
                  <div
                    key={months[i]}
                    className={`flex h-[58px] items-center gap-2.5 pl-4 md:pl-5 ${line.first ? "border-t border-border" : ""}`}
                  >
                    <div className="h-2.5 min-w-[40px] flex-1 rounded-full bg-panel">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${maxByCurrency[line.currency] ? Math.round((v / maxByCurrency[line.currency]) * 100) : 0}%`,
                          background: monthColor(i, months.length),
                        }}
                      />
                    </div>
                    <MaskedAmount className="w-[84px] flex-none text-right text-[15px] font-bold">
                      {v > 0 ? formatMoney(v, line.currency) : "–"}
                    </MaskedAmount>
                    {i > 0 ? <Delta diff={v - line.values[i - 1]} currency={line.currency} /> : <span className="w-[64px] flex-none" />}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );

  return (
    <>
      <TopBar title="Compare months" hideAddButton hideThemeButton controls={chips} />

      {error && <div className="rounded-2xl bg-warn/10 px-4 py-3 text-sm font-medium text-warn">{error}</div>}

      {loading ? (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
          <div className="h-[220px] animate-pulse rounded-[30px] bg-card" />
          <div className="h-[320px] animate-pulse rounded-[32px] bg-card" />
        </div>
      ) : !error && !hasData ? (
        <div className="flex flex-col items-center gap-1 rounded-[32px] bg-card py-16 text-center">
          <p className="text-base font-semibold">No data for these months.</p>
          <p className="text-sm text-muted-foreground">Add another month, or log income and expenses first.</p>
        </div>
      ) : (
        !error && (
          <>
            {monthCards}
            {categoryCard}
          </>
        )
      )}
    </>
  );
};

export default Compare;
