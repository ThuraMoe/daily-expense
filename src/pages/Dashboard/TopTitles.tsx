import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { ExpenseRecord } from "@/context/PanelContext";
import MaskedAmount from "@/components/MaskedAmount";
import CategoryIcon from "@/components/CategoryIcon";
import { formatMoney } from "@/utils/money";
import { spendingPath, topTitlesByCategory } from "@/utils/titles";

interface TopTitlesProps {
  /** Expenses of the Home period. */
  expenses: ExpenseRecord[];
  /** Currency code of the front money card. */
  currency: string;
  /** First month of the period, YYYY-MM. */
  from: string;
  /** Last month of the period, YYYY-MM. */
  to: string;
}

/**
 * TopTitles
 *
 * Home's "Top titles" card, under "By category": one tile per category with
 * spending in the period (front currency), biggest category first. Each tile
 * shows the category, its most-spent title, that title's amount and
 * "14× · 57% of category". The tiles scroll sideways; a fade with a › (or ‹)
 * button shows there are more. A tap opens the category's spending page.
 * Nothing is shown when there is no spending.
 *
 * @param {TopTitlesProps} props
 */
const TopTitles = ({ expenses, currency, from, to }: TopTitlesProps) => {
  const rows = useMemo(() => topTitlesByCategory(expenses, currency), [expenses, currency]);
  const stripRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const updateEdges = () => {
    const el = stripRef.current;
    if (!el) return;
    const next = { start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 };
    setEdges((prev) => (prev.start === next.start && prev.end === next.end ? prev : next));
  };
  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [rows.length]);
  /** Scrolls the strip most of its width left (-1) or right (1). */
  const scrollStrip = (dir: -1 | 1) => {
    const el = stripRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75 });
  };

  if (rows.length === 0) return null;

  return (
    <section aria-label="Top titles" className="flex flex-col gap-3 rounded-[28px] bg-card py-5 md:rounded-[32px] md:py-7">
      <div className="flex items-baseline justify-between gap-3 px-5 md:px-8">
        <h2 className="text-[21px] font-bold md:text-[28px]">Top titles</h2>
        <span className="text-sm text-muted-foreground">by category</span>
      </div>
      {/* Touches here only scroll the strip (data-no-swipe keeps page swipes out). */}
      <div className="relative" data-no-swipe>
        <div
          ref={stripRef}
          onScroll={updateEdges}
          className="scrollbar-none flex snap-x snap-mandatory scroll-px-5 gap-2.5 overflow-x-auto scroll-smooth px-5 md:scroll-px-8 md:gap-3 md:px-8"
        >
          {rows.map((r) => {
            const pct = r.total > 0 ? Math.round((r.top.total / r.total) * 100) : 0;
            return (
              <Link
                key={r.category}
                to={spendingPath(r.category, { from, to, cur: currency })}
                aria-label={`${r.category}: top title ${r.top.name}`}
                data-top-title={r.category}
                data-inner-card
                className="flex w-[158px] flex-none snap-start flex-col gap-1 rounded-[20px] bg-panel p-3 transition-colors hover:bg-panel/70 md:w-[210px] md:p-4"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <CategoryIcon category={r.category} size={28} />
                  <span className="min-w-0 truncate text-sm font-bold">{r.category}</span>
                </span>
                <span className="mt-1.5 truncate text-[15px] font-semibold">{r.top.name}</span>
                <MaskedAmount className="truncate text-xl font-bold md:text-[22px]">
                  {formatMoney(r.top.total, currency)}
                </MaskedAmount>
                <span className="truncate text-xs font-semibold text-muted-foreground">
                  {r.top.count}× · {pct}% of category
                </span>
              </Link>
            );
          })}
        </div>
        {!edges.start && (
          <div data-fade
                className="pointer-events-none absolute inset-y-0 left-0 flex w-14 items-center bg-gradient-to-r from-card from-30% to-transparent pl-1.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Previous titles"
              onClick={() => scrollStrip(-1)}
              className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-card shadow-[0_2px_10px_rgba(11,11,18,0.18)]"
            >
              <ChevronLeft size={20} />
            </button>
          </div>
        )}
        {!edges.end && (
          <div data-fade
                className="pointer-events-none absolute inset-y-0 right-0 flex w-14 items-center justify-end bg-gradient-to-l from-card from-30% to-transparent pr-1.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label="More titles"
              onClick={() => scrollStrip(1)}
              className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-card shadow-[0_2px_10px_rgba(11,11,18,0.18)]"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default TopTitles;
