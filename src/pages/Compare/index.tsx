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
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { app } from "@/firebaseConfig";
import MaskedAmount from "@/components/MaskedAmount";
import MonthPicker from "@/components/DateFilter/MonthPicker";
import { MONTH_NAMES } from "@/components/DateFilter/types";
import { getCategoryMeta } from "@/utils/CategoryConfig";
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
 * Which direction counts as "good" for a row.
 * "up" — a higher number is good (income, money left).
 * "down" — a lower number is good (spending).
 */
type GoodDirection = "up" | "down";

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
 * formatMonthLabel
 *
 * Turns a YYYY-MM string into a short label such as "Nov 2026".
 *
 * @param {string} month - YYYY-MM string.
 * @returns {string} Short month label.
 */
function formatMonthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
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
 * DeltaBadge
 *
 * Shows the change from the previous month under a cell value, with an arrow.
 * Green means the change is good for this row, red means it is bad.
 *
 * @param {number} delta - This month minus the previous month.
 * @param {GoodDirection} good - Which direction counts as good for this row.
 * @param {string} currency - Currency symbol of the amount.
 */
const DeltaBadge = ({
  delta,
  good,
  currency,
}: {
  delta: number;
  good: GoodDirection;
  currency: string;
}) => {
  if (Math.abs(delta) < 0.005) return null;
  const isUp = delta > 0;
  const isGood = good === "up" ? isUp : !isUp;
  const Icon = isUp ? ArrowUp : ArrowDown;
  return (
    <span
      className={`mt-0.5 flex items-center justify-end gap-0.5 text-[10px] font-medium ${
        isGood ? "text-emerald-600" : "text-destructive"
      }`}
    >
      <Icon size={10} />
      <MaskedAmount>{formatMoney(Math.abs(delta), currency)}</MaskedAmount>
    </span>
  );
};

/**
 * AmountCell
 *
 * One table cell: one line per currency used in this row, each with the change
 * from the month to its left. Currencies are never added together.
 *
 * @param {CurrencyTotals} value - This month's totals.
 * @param {CurrencyTotals | undefined} prev - The previous column's totals, or undefined for the first column.
 * @param {string[]} currencies - Currencies to show in this row (same for every column).
 * @param {GoodDirection} good - Which direction counts as good for this row.
 * @param {string} className - Extra classes for the amount text.
 */
const AmountCell = ({
  value,
  prev,
  currencies,
  good,
  className = "",
}: {
  value: CurrencyTotals;
  prev: CurrencyTotals | undefined;
  currencies: string[];
  good: GoodDirection;
  className?: string;
}) => (
  <td className="px-3 py-2.5 text-right align-top">
    {currencies.length === 0 && <span className="block text-muted-foreground">–</span>}
    {currencies.map((c) => {
      const n = value[c] ?? 0;
      return (
        <span key={c} className="mb-1 block last:mb-0">
          <span className={`block whitespace-nowrap tabular-nums ${className}`}>
            <MaskedAmount>{Math.abs(n) < 0.005 ? "–" : formatMoney(n, c)}</MaskedAmount>
          </span>
          {prev !== undefined && (
            <DeltaBadge delta={n - (prev[c] ?? 0)} good={good} currency={c} />
          )}
        </span>
      );
    })}
  </td>
);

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
 * Compare
 *
 * Month-by-month comparison page. The user picks up to six months and sees
 * income, spending, money left, and spending per category side by side,
 * one column per month. Each column shows the change from the column to its left.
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

  const incomeCurrencies = usedCurrencies(columns.map((c) => c.income));
  const spentCurrencies = usedCurrencies(columns.map((c) => c.spent));
  const leftCurrencies = usedCurrencies(lefts);
  const hasData = incomeCurrencies.length > 0 || spentCurrencies.length > 0;
  const atMax = months.length >= MAX_MONTHS;

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      {/* Page header */}
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Compare Months</h1>
        <p className="text-sm text-muted-foreground">
          Income, spending, and categories side by side.
        </p>
      </div>

      {/* Month selector */}
      <div className="flex flex-wrap items-center gap-2">
        {months.map((m) => (
          <span
            key={m}
            className="flex items-center gap-1 rounded-xl border border-border bg-card py-1.5 pl-3 pr-1.5 text-sm font-medium text-foreground shadow-sm"
          >
            {formatMonthLabel(m)}
            <button
              type="button"
              onClick={() => removeMonth(m)}
              disabled={months.length <= 1}
              aria-label={`Remove ${formatMonthLabel(m)}`}
              className="rounded-md p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
            >
              <X size={14} />
            </button>
          </span>
        ))}

        <Popover.Root open={pickerOpen} onOpenChange={setPickerOpen}>
          <Popover.Trigger asChild>
            <button
              type="button"
              disabled={atMax}
              className="flex items-center gap-1.5 rounded-xl border border-dashed border-border px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
            >
              <Plus size={14} />
              Add month
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={8}
              className="z-50 w-72 rounded-2xl border border-border bg-popover p-4 shadow-xl animate-in fade-in-0 zoom-in-95"
            >
              <MonthPicker selected="" onSelect={addMonth} />
              <Popover.Arrow className="fill-border" />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        {atMax && (
          <span className="text-xs text-muted-foreground">Up to {MAX_MONTHS} months.</span>
        )}
      </div>

      {months.length < 2 && (
        <p className="text-sm text-muted-foreground">Add another month to compare.</p>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
          Loading…
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Empty */}
      {!loading && !error && !hasData && (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-muted-foreground">
          <p className="text-sm font-medium">No data for these months.</p>
          <p className="text-xs">Add an expense or log income to compare.</p>
        </div>
      )}

      {/* Comparison table */}
      {!loading && !error && hasData && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="sticky left-0 z-10 bg-card px-3 py-2.5 text-left align-top text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  &nbsp;
                </th>
                {months.map((m) => (
                  <th
                    key={m}
                    className="whitespace-nowrap px-3 py-2.5 text-right text-xs font-semibold text-foreground"
                  >
                    {formatMonthLabel(m)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* Summary rows */}
              <tr className="border-b border-border/60">
                <th className="sticky left-0 z-10 bg-card px-3 py-2.5 text-left align-top font-medium text-emerald-600">
                  Income
                </th>
                {columns.map((c, i) => (
                  <AmountCell
                    key={months[i]}
                    value={c.income}
                    prev={i > 0 ? columns[i - 1].income : undefined}
                    currencies={incomeCurrencies}
                    good="up"
                    className="font-semibold text-emerald-600"
                  />
                ))}
              </tr>
              <tr className="border-b border-border/60">
                <th className="sticky left-0 z-10 bg-card px-3 py-2.5 text-left align-top font-medium text-primary">
                  Spent
                </th>
                {columns.map((c, i) => (
                  <AmountCell
                    key={months[i]}
                    value={c.spent}
                    prev={i > 0 ? columns[i - 1].spent : undefined}
                    currencies={spentCurrencies}
                    good="down"
                    className="font-semibold text-primary"
                  />
                ))}
              </tr>
              <tr className="border-b border-border">
                <th className="sticky left-0 z-10 bg-card px-3 py-2.5 text-left align-top font-medium text-foreground">
                  Money left
                </th>
                {lefts.map((left, i) => (
                  <AmountCell
                    key={months[i]}
                    value={left}
                    prev={i > 0 ? lefts[i - 1] : undefined}
                    currencies={leftCurrencies}
                    good="up"
                    className="font-semibold text-foreground"
                  />
                ))}
              </tr>

              {/* Category rows */}
              {categories.length > 0 && (
                <tr>
                  <th className="sticky left-0 z-10 bg-card px-3 pb-1 pt-4 text-left text-xs font-medium uppercase tracking-wide whitespace-nowrap text-muted-foreground">
                    By category
                  </th>
                  <td colSpan={months.length} />
                </tr>
              )}
              {categories.map((cat) => {
                const { color, Icon } = getCategoryMeta(cat);
                const catCurrencies = usedCurrencies(columns.map((c) => c.byCategory[cat] ?? emptyTotals()));
                return (
                  <tr key={cat} className="border-t border-border/40">
                    <th className="sticky left-0 z-10 bg-card px-3 py-2.5 text-left align-top font-normal text-foreground">
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <Icon size={14} style={{ color }} className="shrink-0" />
                        {cat}
                      </span>
                    </th>
                    {columns.map((c, i) => (
                      <AmountCell
                        key={months[i]}
                        value={c.byCategory[cat] ?? emptyTotals()}
                        prev={i > 0 ? columns[i - 1].byCategory[cat] ?? emptyTotals() : undefined}
                        currencies={catCurrencies}
                        good="down"
                      />
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Compare;
