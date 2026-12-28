import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";

import { usePanels } from "@/context/PanelContext";
import TopBar from "@/layout/TopBar";
import CategoryIcon from "@/components/CategoryIcon";
import MaskedAmount from "@/components/MaskedAmount";
import { getCategoryColor } from "@/utils/CategoryConfig";
import { currencyCode, formatMoney } from "@/utils/money";
import { formatDay } from "@/utils/period";
import { groupTitles, spendingPath } from "@/utils/titles";
import { Garland, GoldBorder, RowDeco, SnowCap } from "@/components/theme/Christmas";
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
 * CategoryPage
 *
 * Spending of one category (route /spending/:category, opened from Home's
 * "Top titles" or the "By category" list). Query: from, to (YYYY-MM), cur
 * (currency code), view ("all" for the All tab).
 * - Header: back, the category icon and name, and "‹ December 2026 ›" (phone:
 *   swipe the bar to change month).
 * - Total spent card: total, "32 times · 4 titles", and a currency switch when
 *   the category has spending in more than one currency.
 * - "By title": one row per title (same name, ignoring case and spaces), biggest
 *   first, with times, share and a bar in the category colour; a tap opens the
 *   title page.
 * - "All": every expense by date, newest first; "Not counted" ones are faded and
 *   left out of totals; a tap opens the edit panel.
 * Data is read live from /daily-expenses for the months of the period.
 *
 * @returns {JSX.Element} The category page.
 */
const CategoryPage = () => {
  const category = useParams().category ?? "Others";
  const { from, to, cur, params, change, shift } = useSpendingParams();
  const { items, loading, error } = useCategoryExpenses(category, from, to);
  const { openEditExpense } = usePanels();
  const view = params.get("view") === "all" ? "all" : "titles";

  const { list: currencies, chosen } = pickCurrency(items, cur);
  const shown = useMemo(() => items.filter((e) => currencyCode(e.currency) === chosen), [items, chosen]);
  const titles = useMemo(() => groupTitles(shown).filter((t) => t.count > 0), [shown]);
  const total = titles.reduce((s, t) => s + t.total, 0);
  const times = titles.reduce((s, t) => s + t.count, 0);
  const groups = useGroupByDate(shown);
  const color = getCategoryColor(category);
  const link = { from, to, cur: chosen };

  // Christmas pine garland at the end of the list. With a short list (one title, or one
  // expense in All) it moves to the bottom of the phone screen, just above the nav.
  const short = view === "all" ? shown.length <= 1 : titles.length <= 1;
  const garland = short ? (
    <>
      <Garland fixed />
      <div className="hidden md:block">
        <Garland />
      </div>
    </>
  ) : (
    <Garland />
  );

  const tabs = (
    <div role="tablist" aria-label="View" className="grid grid-cols-2 gap-1 rounded-[20px] bg-card p-1.5">
      {(["titles", "all"] as const).map((v) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={view === v}
          onClick={() => change({ view: v })}
          className={`h-11 rounded-[15px] text-base font-bold transition-colors ${
            view === v ? "bg-selected text-selected-foreground" : "text-foreground"
          }`}
        >
          {v === "titles" ? "By title" : "All"}
        </button>
      ))}
    </div>
  );

  const byTitle = (
    <ul className="xm-host rounded-[26px] bg-card px-5 py-2 md:rounded-[32px] md:px-7">
      <SnowCap seed={23} />
      {titles.map((t) => {
        const pct = total > 0 ? Math.round((t.total / total) * 100) : 0;
        return (
          <li key={t.key} className="border-t border-border first:border-t-0">
            <Link
              to={spendingPath(category, link, t.name)}
              data-title-row={t.key}
              className="flex flex-col gap-1.5 py-3.5"
            >
              <span className="xm-host flex items-baseline justify-between gap-3">
                <RowDeco seed={t.key} />
                <span className="min-w-0 truncate text-[17px] font-bold">{t.name}</span>
                <MaskedAmount className="flex-none text-[17px] font-bold">{formatMoney(t.total, chosen)}</MaskedAmount>
              </span>
              <span className="flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
                <span>
                  {t.count} {t.count === 1 ? "time" : "times"}
                </span>
                <span>{pct}%</span>
              </span>
              <span data-bar-track className="h-1.5 overflow-hidden rounded-full bg-panel">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${total > 0 ? Math.max(2, (t.total / total) * 100) : 0}%`, background: color }}
                />
              </span>
            </Link>
          </li>
        );
      })}
      {garland}
      <FirSprays as="li" />
    </ul>
  );

  const all = (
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
                className={`xm-host flex h-[60px] w-full items-center gap-3 border-t border-border text-left ${off ? "opacity-45" : ""}`}
              >
                <RowDeco seed={e.id} />
                <CategoryIcon category={e.category} size={36} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[15px] font-bold">{e.name}</span>
                  {off ? (
                    <span className="text-xs font-bold text-muted-foreground">Not counted</span>
                  ) : (
                    e.note && <span className="truncate text-xs text-muted-foreground">{e.note}</span>
                  )}
                </span>
                <MaskedAmount className="text-[15px] font-bold">{formatMoney(Number(e.amount), chosen)}</MaskedAmount>
              </button>
            );
          })}
        </div>
      ))}
      {garland}
    </section>
  );

  return (
    <>
      <TopBar title={category} webLeft={<BackButton />} phoneLeading={<BackButton />} hideTitleOnPhone hideAddButton />

      <div className="flex w-full max-w-[720px] flex-col gap-3.5 md:gap-4">
        <div className="flex items-center gap-3">
          <CategoryIcon category={category} size={48} />
          <h1 className="min-w-0 truncate text-[28px] font-bold tracking-[-0.5px] text-title md:text-[34px]">{category}</h1>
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
            No {category} spending in {periodText(from, to)}.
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
                  {times} {times === 1 ? "time" : "times"} · {titles.length} {titles.length === 1 ? "title" : "titles"}
                </span>
              </div>
            </section>
            {tabs}
            {view === "all" ? all : titles.length > 0 ? byTitle : (
              <p className="rounded-[26px] bg-card px-5 py-10 text-center text-[15px] text-muted-foreground">
                Nothing counted in totals. See All.
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
};

export default CategoryPage;
