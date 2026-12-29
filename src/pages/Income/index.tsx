import { useEffect, useMemo, useState } from "react";
import { endAt, get, getDatabase, onValue, orderByKey, query, ref, startAt } from "firebase/database";
import type { User } from "firebase/auth";
import { Link } from "react-router-dom";
import { ArrowUp, ChevronLeft, Pencil } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { usePanels, type IncomeRecord } from "@/context/PanelContext";
import { app } from "@/firebaseConfig";
import TopBar from "@/layout/TopBar";
import MaskedAmount from "@/components/MaskedAmount";
import { formatMoney, formatTotals, sumByCurrency, type CurrencyTotals } from "@/utils/money";
import { formatDay, formatMonth, todayKey } from "@/utils/period";
import Tip from "@/components/Tip";
import { GoldBorder, RowDeco, SnowCap } from "@/components/theme/Christmas";
import { FirSprays, ForestAnimal } from "@/components/theme/Forest";

interface IncomeGroup {
  yearMonth: string;
  items: IncomeRecord[];
  totals: CurrencyTotals;
}

/**
 * groupByMonth
 *
 * Groups income records by YYYY-MM, newest month first, newest date first.
 *
 * @param {IncomeRecord[]} records - Flat list of income records.
 * @returns {IncomeGroup[]} Records grouped by month with per-currency totals.
 */
function groupByMonth(records: IncomeRecord[]): IncomeGroup[] {
  const map = new Map<string, IncomeRecord[]>();
  for (const r of records) {
    if (!map.has(r.yearMonth)) map.set(r.yearMonth, []);
    map.get(r.yearMonth)!.push(r);
  }
  return [...map.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([yearMonth, items]) => ({
      yearMonth,
      items: [...items].sort((a, b) => b.date.localeCompare(a.date) || (a.id < b.id ? 1 : -1)),
      totals: sumByCurrency(items),
    }));
}

/**
 * Income
 *
 * Income page: a dark card with this month's income (and what was spent so far),
 * then income grouped by month. Add income opens the add income panel; Edit on a
 * row (or tapping it on phone) opens the same panel to change or delete it.
 *
 * Firebase: /expenses/users/{uid}/income/{YYYY-MM}/{incomeId}; this month's
 * expenses are read once for the "spent so far" line.
 *
 * @returns {JSX.Element} The income page.
 */
const Income = () => {
  const { currentUser } = useAuth() as unknown as { currentUser: User | null };
  const { openAddIncome, openEditIncome } = usePanels();
  const [records, setRecords] = useState<IncomeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [spentThisMonth, setSpentThisMonth] = useState<CurrencyTotals | null>(null);
  const thisMonth = todayKey().slice(0, 7);

  // All income records (live).
  useEffect(() => {
    if (!currentUser) return;
    return onValue(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/income`),
      (snap) => {
        const flat: IncomeRecord[] = [];
        snap.forEach((monthSnap) => {
          const yearMonth = monthSnap.key as string;
          monthSnap.forEach((rec) => {
            const v = rec.val() as Partial<IncomeRecord>;
            flat.push({
              id: rec.key as string,
              yearMonth,
              amount: Number(v.amount ?? 0),
              currency: v.currency ?? "$",
              source: v.source ?? "",
              date: v.date ?? `${yearMonth}-01`,
              note: v.note ?? "",
            });
          });
        });
        setRecords(flat);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error("Failed to load income:", err);
        setError("Failed to load income. Please try again.");
        setLoading(false);
      }
    );
  }, [currentUser]);

  // This month's spending, for the "spent so far" line.
  useEffect(() => {
    if (!currentUser) return;
    get(
      query(
        ref(getDatabase(app), `expenses/users/${currentUser.uid}/daily-expenses`),
        orderByKey(),
        startAt(`${thisMonth}-01`),
        endAt(`${thisMonth}-99`)
      )
    )
      .then((snap) => {
        const list: { amount: number; currency?: string; active?: boolean }[] = [];
        snap.forEach((day) => {
          day.forEach((rec) => {
            list.push(rec.val());
          });
        });
        setSpentThisMonth(sumByCurrency(list));
      })
      .catch((err) => console.error("Failed to load this month's spending:", err));
  }, [currentUser, thisMonth]);

  const groups = useMemo(() => groupByMonth(records), [records]);
  const current = groups.find((g) => g.yearMonth === thisMonth);
  const currentTotals = current?.totals ?? sumByCurrency([]);

  const addButton = (
    <button
      type="button"
      onClick={openAddIncome}
      className="hidden h-[56px] rounded-[20px] bg-selected px-7 text-[17px] font-bold text-selected-foreground md:block"
    >
      Add income
    </button>
  );

  return (
    <>
      <TopBar
        title="Income"
        hideAddButton
        controls={<div className="hidden md:contents">{addButton}</div>}
        phoneLeading={
          <Link
            to="/settings"
            aria-label="Back to Me"
            className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-card"
          >
            <ChevronLeft size={22} />
          </Link>
        }
      />

      {error && <div className="rounded-2xl bg-warn/10 px-4 py-3 text-sm font-medium text-warn">{error}</div>}

      {loading ? (
        <div className="flex flex-col gap-3.5" aria-busy="true" aria-label="Loading">
          <div className="h-[140px] animate-pulse rounded-[26px] bg-card" />
          <div className="h-[200px] animate-pulse rounded-[26px] bg-card" />
        </div>
      ) : (
        <div className="flex flex-col gap-3.5 md:max-w-[760px]">
          <div className="xm-host flex flex-col gap-1.5 rounded-[26px] bg-income-card px-[22px] py-5 text-income-card-foreground">
            <GoldBorder inset={6} radius={20} />
            <SnowCap seed={11} />
            <ForestAnimal name="fawn" corners={["tr", "br"]} />
            <span className="text-sm opacity-80">{formatMonth(thisMonth)}</span>
            <MaskedAmount
              className={`font-bold leading-tight tracking-[-1px] md:text-[38px] ${
                Object.values(currentTotals).filter((n) => n > 0).length > 1 ? "text-[26px]" : "text-[34px]"
              }`}
            >
              {formatTotals(currentTotals)}
            </MaskedAmount>
            <span className="text-sm opacity-80">
              {current?.items.length ?? 0} {(current?.items.length ?? 0) === 1 ? "entry" : "entries"}
              {spentThisMonth && (
                <>
                  {" · "}
                  <MaskedAmount>{formatTotals(spentThisMonth)}</MaskedAmount> spent so far
                </>
              )}
            </span>
          </div>

          {groups.length === 0 ? (
            <div className="flex flex-col items-center gap-1 rounded-[26px] bg-card py-14 text-center">
              <ForestAnimal name="frog" inline />
              <p className="text-base font-semibold">No income yet.</p>
              <p className="text-sm text-muted-foreground">Use Add income to log your salary or other money in.</p>
            </div>
          ) : (
            groups.map((g, gi) => (
              <section key={g.yearMonth} className="xm-host rounded-[26px] bg-card px-4 py-2 md:px-6">
                <FirSprays />
                {gi === 0 && <SnowCap seed={23} />}
                <div className="flex justify-between gap-3 pb-1.5 pt-2.5 text-[15px] font-bold">
                  <span>{formatMonth(g.yearMonth)}</span>
                  <MaskedAmount className="text-right text-good">{formatTotals(g.totals)}</MaskedAmount>
                </div>
                {g.items.map((r) => (
                  <div key={r.id} className="flex h-[60px] items-center gap-3 border-t border-border">
                    <button
                      type="button"
                      onClick={() => openEditIncome(r)}
                      aria-label={`Edit ${r.source || "income"}`}
                      className="xm-host flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <RowDeco seed={r.id} density={0.6} />
                      <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-xl bg-good/15 text-good">
                        <ArrowUp size={18} strokeWidth={1.8} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[15px] font-bold">{r.source || "Income"}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {formatDay(r.date, "short")}
                          {r.note ? ` · ${r.note}` : ""}
                        </span>
                      </span>
                      <MaskedAmount className="text-[15px] font-bold text-good">{formatMoney(r.amount, r.currency)}</MaskedAmount>
                    </button>
                    <Tip label="Edit or delete">
                      <button
                        type="button"
                        aria-label={`Edit ${r.source || "income"}`}
                        onClick={() => openEditIncome(r)}
                        className="hidden h-[42px] w-[42px] flex-none items-center justify-center rounded-full border-[1.5px] border-foreground md:flex"
                      >
                        <Pencil size={17} strokeWidth={1.8} />
                      </button>
                    </Tip>
                  </div>
                ))}
              </section>
            ))
          )}
        </div>
      )}
    </>
  );
};

export default Income;
