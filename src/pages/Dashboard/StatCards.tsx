import { TrendingUp, TrendingDown, Wallet } from "lucide-react";
import MaskedAmount from "@/components/MaskedAmount";
import {
  CURRENCIES,
  emptyTotals,
  formatMoney,
  formatTotals,
  hasAnyAmount,
  type CurrencyTotals,
} from "@/utils/money";

interface StatCardsProps {
  totalIncome: CurrencyTotals;
  totalExpenses: CurrencyTotals;
  periodLabel: string;
  /** Spending in the same days of the previous month, with a label such as "Nov 1–21". Undefined when not applicable. */
  prevExpenses?: { totals: CurrencyTotals; label: string };
}

/**
 * StatCards
 *
 * Renders three summary stat cards: Total Income, Total Spent, and Money Left,
 * each showing every currency separately. When prevExpenses is provided, the
 * change in "$" spending against the same days of last month is shown.
 *
 * @param {StatCardsProps} props
 */
const StatCards = ({
  totalIncome,
  totalExpenses,
  periodLabel,
  prevExpenses,
}: StatCardsProps) => {
  const moneyLeft = emptyTotals();
  for (const c of CURRENCIES) moneyLeft[c] = (totalIncome[c] ?? 0) - (totalExpenses[c] ?? 0);
  const leftPositive = CURRENCIES.every((c) => moneyLeft[c] >= 0);

  // Change in "$" spending against the same days of last month.
  const delta = prevExpenses ? totalExpenses["$"] - prevExpenses.totals["$"] : null;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {/* Income */}
      <div className="rounded-2xl bg-emerald-500/10 px-4 py-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-600" />
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-600/70">
            Income
          </p>
        </div>
        <p className="mt-2 text-2xl font-bold text-emerald-600">
          <MaskedAmount>{formatTotals(totalIncome)}</MaskedAmount>
        </p>
        <p className="mt-0.5 text-[10px] text-emerald-600/60">{periodLabel}</p>
      </div>

      {/* Spent */}
      <div className="rounded-2xl bg-primary/10 px-4 py-4">
        <div className="flex items-center gap-2">
          <TrendingDown className="h-4 w-4 text-primary" />
          <p className="text-xs font-medium uppercase tracking-wide text-primary/70">
            Spent
          </p>
        </div>
        <p className="mt-2 text-2xl font-bold text-primary">
          <MaskedAmount>{formatTotals(totalExpenses)}</MaskedAmount>
        </p>
        {delta !== null && prevExpenses ? (
          <p
            className={`mt-0.5 text-[10px] font-medium ${
              delta > 0
                ? "text-destructive/80"
                : delta < 0
                ? "text-emerald-600/80"
                : "text-muted-foreground"
            }`}
          >
            <MaskedAmount>
              {delta > 0
                ? `${formatMoney(delta, "$")} more than ${prevExpenses.label}`
                : delta < 0
                ? `${formatMoney(Math.abs(delta), "$")} less than ${prevExpenses.label}`
                : `Same as ${prevExpenses.label}`}
            </MaskedAmount>
          </p>
        ) : (
          <p className="mt-0.5 text-[10px] text-primary/60">{periodLabel}</p>
        )}
      </div>

      {/* Money Left */}
      <div
        className={`rounded-2xl px-4 py-4 ${
          leftPositive ? "bg-emerald-500/10" : "bg-destructive/10"
        }`}
      >
        <div className="flex items-center gap-2">
          <Wallet
            className={`h-4 w-4 ${leftPositive ? "text-emerald-600" : "text-destructive"}`}
          />
          <p
            className={`text-xs font-medium uppercase tracking-wide ${
              leftPositive ? "text-emerald-600/70" : "text-destructive/70"
            }`}
          >
            Left
          </p>
        </div>
        <p
          className={`mt-2 text-2xl font-bold ${
            leftPositive ? "text-emerald-600" : "text-destructive"
          }`}
        >
          <MaskedAmount>
            {hasAnyAmount(totalIncome) || hasAnyAmount(totalExpenses)
              ? formatTotals(moneyLeft)
              : "–"}
          </MaskedAmount>
        </p>
        <p
          className={`mt-0.5 text-[10px] ${
            leftPositive ? "text-emerald-600/60" : "text-destructive/60"
          }`}
        >
          {periodLabel}
        </p>
      </div>
    </div>
  );
};

export default StatCards;
