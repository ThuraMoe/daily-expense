import { useMemo } from "react";
import { useParams } from "react-router-dom";

import { usePanels } from "@/context/PanelContext";
import TopBar from "@/layout/TopBar";
import CategoryIcon from "@/components/CategoryIcon";
import MaskedAmount from "@/components/MaskedAmount";
import { currencyCode, formatMoney } from "@/utils/money";
import { formatDay } from "@/utils/period";
import { groupTitles, titleKey } from "@/utils/titles";
import { GoldBorder, RowDeco, SnowCap, SnowHills } from "@/components/theme/Christmas";
import { FirSprays } from "@/components/theme/Forest";
import {
  BackButton,
  CurrencyTabs,
  PeriodNav,
  periodText,
  pickCurrency,
  useCategoryExpenses,
  useGroupByDate,
  useSpendingParams,
} from "./shared";

/**
 * TitlePage
 *
 * Every expense of one title in a category (route /spending/:category/title,
 * opened from the category page). Query: name (the title; case and spaces do
 * not matter), from, to (YYYY-MM), cur (currency code).
 * - Header: back, the title and its category, and "‹ December 2026 ›".
 * - Total card: total, "14 times · avg $6.32" (counted expenses only).
 * - The expenses by date, newest first, with the note under the name; "Not
 *   counted" ones are faded. A tap opens the edit panel; the list updates live,
 *   and when nothing is left under the title (after a rename) it says so.
 *
 * @returns {JSX.Element} The title page.
 */
const TitlePage = () => {
  const category = useParams().category ?? "Others";
  const { from, to, cur, params, change, shift } = useSpendingParams();
  const asked = params.get("name") ?? "";
  const key = titleKey(asked, category);
  const { items, loading, error } = useCategoryExpenses(category, from, to);
  const { openEditExpense } = usePanels();

  const matches = useMemo(() => items.filter((e) => titleKey(e.name, e.category) === key), [items, key]);
  const { list: currencies, chosen } = pickCurrency(matches, cur);
  const shown = useMemo(() => matches.filter((e) => currencyCode(e.currency) === chosen), [matches, chosen]);
  const group = useMemo(() => groupTitles(shown)[0], [shown]);
  const name = group?.name ?? (asked.trim() || category);
  const total = group?.total ?? 0;
  const times = group?.count ?? 0;
  const groups = useGroupByDate(shown);

  return (
    <>
      <TopBar title={name} webLeft={<BackButton />} phoneLeading={<BackButton />} hideTitleOnPhone hideAddButton />

      <div className="flex w-full max-w-[720px] flex-col gap-3.5 md:gap-4">
        <div className="flex items-center gap-3">
          <CategoryIcon category={category} size={48} />
          <div className="flex min-w-0 flex-col">
            <h1 className="truncate text-[26px] font-bold leading-tight tracking-[-0.5px] text-title md:text-[32px]">{name}</h1>
            <span className="truncate text-[15px] text-muted-foreground">{category}</span>
          </div>
        </div>

        <PeriodNav from={from} to={to} onShift={shift} />

        {error && <div className="rounded-2xl bg-warn/10 px-4 py-3 text-sm font-medium text-warn">{error}</div>}

        {loading ? (
          <div className="flex flex-col gap-3.5" aria-busy="true" aria-label="Loading">
            <div className="h-[110px] animate-pulse rounded-[26px] bg-card" />
            <div className="h-[300px] animate-pulse rounded-[26px] bg-card" />
          </div>
        ) : shown.length === 0 ? (
          <p className="rounded-[26px] bg-card px-5 py-12 text-center text-base font-semibold text-muted-foreground">
            {items.length > 0
              ? "Nothing left under this title."
              : `No ${category} spending in ${periodText(from, to)}.`}
          </p>
        ) : (
          <>
            <section data-xm-money className="xm-host flex flex-col gap-1 rounded-[26px] bg-card px-5 py-4 md:rounded-[32px] md:px-7 md:py-5">
              <FirSprays />
              <GoldBorder inset={6} radius={20} />
              <SnowCap seed={11} />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[15px] text-muted-foreground">Total spent</span>
                <CurrencyTabs list={currencies} value={chosen} onChange={(c) => change({ cur: c })} />
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <MaskedAmount className="text-[34px] font-bold tracking-[-0.5px]">
                  <span data-total>{formatMoney(total, chosen)}</span>
                </MaskedAmount>
                <span className="text-sm text-muted-foreground" data-summary>
                  {times} {times === 1 ? "time" : "times"}
                  {times > 0 && (
                    <>
                      {" · avg "}
                      <MaskedAmount>{formatMoney(total / times, chosen)}</MaskedAmount>
                    </>
                  )}
                </span>
              </div>
            </section>

            <section className="xm-host rounded-[26px] bg-card px-4 pb-2 pt-1 md:rounded-[32px] md:px-7 md:pb-4">
              <FirSprays />
              <SnowCap seed={23} />
              {groups.map((g) => (
                <div key={g.date}>
                  <h3 className="pb-1 pt-3 text-[15px] font-bold md:text-base">{formatDay(g.date, "medium")}</h3>
                  {g.items.map((e) => {
                    const off = e.active === false;
                    return (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => openEditExpense(e)}
                        aria-label={`Edit ${e.name}`}
                        className={`xm-host flex min-h-[60px] w-full items-center gap-3 border-t border-border py-2 text-left ${off ? "opacity-45" : ""}`}
                      >
                        <RowDeco seed={e.id} />
                        <CategoryIcon category={e.category} size={36} />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-[15px] font-bold">{e.name}</span>
                          {e.note && <span className="truncate text-xs text-muted-foreground">{e.note}</span>}
                          {off && <span className="text-xs font-bold text-muted-foreground">Not counted</span>}
                        </span>
                        <MaskedAmount className="text-[15px] font-bold">{formatMoney(Number(e.amount), chosen)}</MaskedAmount>
                      </button>
                    );
                  })}
                </div>
              ))}
            </section>
            <SnowHills />
          </>
        )}
      </div>
    </>
  );
};

export default TitlePage;
