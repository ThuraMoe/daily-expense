import { useCallback, useEffect, useRef, useState } from "react";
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
import { Link } from "react-router-dom";
import MonthRangePicker from "@/components/MonthRangePicker";
import { formatMonth, todayKey } from "@/utils/period";
import { useCurrencies } from "@/context/CurrencyContext";
import {
  currencyName,
  currencySymbol,
  shownCurrencies,
  emptyTotals,
  formatMoney,
  orderedCurrencies,
  sumByCategoryAndCurrency,
  sumByCurrency,
  type CurrencyTotals,
} from "@/utils/money";
import Tip from "@/components/Tip";
import { CategoryFilterButton, CategoryFilterPanel } from "@/pages/Compare/CategoryFilter";
import { Garland, RowDeco, SnowCap } from "@/components/theme/Christmas";
import { FirSprays } from "@/components/theme/Forest";
import { useAppearance } from "@/context/AppearanceContext";
import { useTheme } from "@/context/ThemeContext";

/** Most months the user can compare at once. */
const MAX_MONTHS = 12;

/** Above this many months, web shows category cards instead of the table (columns get too narrow). */
const TABLE_MAX_MONTHS = 6;

/**
 * Room the web table needs, in px of card width: the card's side padding, the category
 * column, each month column (amount with the change arrow above it) and the Total column.
 */
const TABLE_PADDING = 60;
const TABLE_CATEGORY_COL = 150;
const TABLE_MONTH_COL = 120;
const TABLE_TOTAL_COL = 110;

/**
 * useWidth
 *
 * The width of one element, kept up to date while the window or the layout changes.
 *
 * @returns {[(el: HTMLElement | null) => void, number]} A ref to put on the element, and its
 *   width in px (0 until it has been drawn).
 */
function useWidth(): [(el: HTMLElement | null) => void, number] {
  const [width, setWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    observer.current = new ResizeObserver(() => setWidth(el.getBoundingClientRect().width));
    observer.current.observe(el);
  }, []);
  return [ref, width];
}

/** Colors for earlier months, newest first; the latest month is always the theme's main color. */
const MONTH_COLORS = [
  "#c9a400", "#7a00d9", "#0f7a3d", "#e0457b", "#0891b2", "#ea580c",
  "#4f46e5", "#65a30d", "#be185d", "#0d9488", "#a16207",
];
/**
 * Christmas month colors for earlier months, newest first (the latest month is burgundy,
 * or bright burgundy in dark): gold, pine, icy blue, rose carry the Christmas look; the
 * rest stay distinct but muted. See themes.md, "Christmas Compare".
 */
const MONTH_COLORS_CHRISTMAS = {
  light: ["#c9a227", "#2f6b3f", "#5f7f9e", "#d26a7e", "#b8692a", "#7d3f8f", "#7f8f2f", "#7a5440", "#2f7f78", "#a8385a", "#8b9099"],
  dark: ["#d9b54a", "#4f9a62", "#8aa6c4", "#e48a9b", "#d08548", "#a66bb8", "#a3b24f", "#a07a62", "#4fa69e", "#cf5f80", "#a9aeb7"],
};
/**
 * Forest month colors for earlier months, newest first (the latest month is forest green,
 * `--month-newest`): honey, soft pink, coral, stream blue, sage (kept far from the green),
 * berry, lavender, bark, teal, pale banana, grey. Chosen by the owner, see the Forest guide.
 */
const MONTH_COLORS_FOREST = {
  light: ["#d4a72c", "#c96f9e", "#e0665e", "#3f7fa6", "#7fa58b", "#9c3b3b", "#8a78c2", "#8a6243", "#2f8f89", "#bfae3e", "#7d847f"],
  dark: ["#e3bb55", "#e09ac0", "#f08a82", "#79b0d4", "#a8c9b2", "#c96a6a", "#b2a4e0", "#b48a68", "#63bdb6", "#ddd07a", "#a3aaa5"],
};

/**
 * New Year month colors for earlier months, newest first (the latest month is purple,
 * `--month-newest`): gold, rose, lilac, orange, crimson, then distinct muted colors.
 */
const MONTH_COLORS_NEWYEAR = {
  light: ["#e0a21b", "#e0559a", "#9b7bd8", "#e07b12", "#b0003a", "#3f8f8a", "#c26fd1", "#8a6243", "#5a78c8", "#a8a032", "#8a8494"],
  dark: ["#f5b73b", "#ff8cc0", "#c9b4ff", "#ffa24d", "#ff7f9e", "#63bdb6", "#e0a0f0", "#c49a78", "#9db4f0", "#ddd07a", "#b3aec0"],
};

/**
 * useStuckHeader
 *
 * Marks the PC category table with `data-stuck` while its month header is pinned to the top
 * of the scrolling page, so the Forest theme can keep the header clear (part of the glass)
 * until rows scroll under it. The header sits 32px above the grid's top when not pinned
 * (see the -32px margin below); once it moves down from there, it is pinned.
 *
 * @param {React.RefObject<HTMLElement | null>} sectionRef - The table card.
 * @param {React.RefObject<HTMLElement | null>} gridRef - The table grid (its first child is a header cell).
 * @param {boolean} on - Only while the Forest theme is shown and the table is drawn.
 */
function useStuckHeader(
  sectionRef: React.RefObject<HTMLElement | null>,
  gridRef: React.RefObject<HTMLElement | null>,
  on: boolean
) {
  useEffect(() => {
    const section = sectionRef.current;
    if (!on || !section) return;
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const grid = gridRef.current;
        const head = grid?.firstElementChild;
        if (!grid || !head) return;
        const stuck = head.getBoundingClientRect().top - (grid.getBoundingClientRect().top - 32) > 1;
        if (stuck) section.dataset.stuck = "";
        else delete section.dataset.stuck;
      });
    };
    check();
    // Scroll events don't bubble, so listen in the capture phase for any scrolling box.
    document.addEventListener("scroll", check, { capture: true, passive: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", check, { capture: true });
      window.removeEventListener("resize", check);
      delete section.dataset.stuck;
    };
  }, [sectionRef, gridRef, on]);
}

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
 * Color dot / bar for a month column: the latest month takes the theme's main color
 * (--month-newest: blue in the Color theme), earlier ones take the other colors in order.
 *
 * @param {number} index - Column index (0 = oldest).
 * @param {number} count - Number of columns.
 * @param {string[]} older - Colors for the earlier months, newest first (per theme).
 * @returns {string} A CSS color.
 */
function monthColor(index: number, count: number, older: string[] = MONTH_COLORS): string {
  if (index === count - 1) return "var(--month-newest)";
  return older[(count - 1 - index - 1) % older.length];
}

/**
 * Delta
 *
 * Change from the month before: "↑ $12" in warn color when spending went up,
 * "↓ $12" in green when it went down. Nothing when unchanged.
 *
 * @param {number} diff - This month minus the month before.
 * @param {string} currency - Currency of the amounts.
 * @param {string} className - Extra classes (for width and alignment).
 */
const Delta = ({ diff, currency, className = "" }: { diff: number; currency: string; className?: string }) => {
  if (Math.abs(diff) < 0.005) return <span className={className} />;
  const up = diff > 0;
  return (
    <MaskedAmount className={`whitespace-nowrap text-[13px] font-bold ${up ? "text-warn" : "text-good"} ${className}`}>
      {up ? "↑" : "↓"} {formatMoney(Math.abs(diff), currency)}
    </MaskedAmount>
  );
};

/**
 * Money
 *
 * One amount in one currency, "–" when there is none, and a minus sign when
 * below zero (money left after spending more than the income).
 *
 * @param {number} value - The amount.
 * @param {string} currency - Its currency.
 * @param {string} className - Extra classes.
 */
const Money = ({ value, currency, className = "" }: { value: number; currency: string; className?: string }) => {
  if (Math.abs(value) < 0.005) return <span className={`text-muted-foreground ${className}`}>–</span>;
  return (
    <MaskedAmount className={`whitespace-nowrap ${className}`}>
      {value < 0 ? `−${formatMoney(-value, currency)}` : formatMoney(value, currency)}
    </MaskedAmount>
  );
};

/**
 * CurrencySwitch
 *
 * The currency switch above the page (the user's currencies, plus any other with data
 * in the chosen months). The page shows one currency at a time; currencies with no
 * income or spending in the chosen months are greyed out. Not shown with only one.
 *
 * @param {string} value - The chosen currency.
 * @param {string[]} options - Currencies to offer.
 * @param {string[]} used - Currencies that have data.
 * @param {(c: string) => void} onChange - Called with the new currency.
 */
const CurrencySwitch = ({
  value,
  options,
  used,
  onChange,
}: {
  value: string;
  options: string[];
  used: string[];
  onChange: (c: string) => void;
}) => (
  <div role="radiogroup" aria-label="Currency" className="flex gap-1 self-start rounded-[16px] bg-card p-1">
    {options.map((c) => (
      <button
        key={c}
        type="button"
        role="radio"
        aria-checked={value === c}
        onClick={() => onChange(c)}
        disabled={!used.includes(c)}
        aria-label={currencyName(c)}
        className={`h-[42px] min-w-[56px] rounded-[12px] px-3 text-[17px] font-bold transition-colors disabled:opacity-35 ${
          value === c ? "bg-selected text-selected-foreground" : "text-foreground"
        }`}
      >
        {currencySymbol(c)}
      </button>
    ))}
  </div>
);

/**
 * Compare
 *
 * Month-by-month comparison page. The user picks up to twelve months (chips, and
 * "Add month" for one month or a range) and one of the user's currencies (currencies are never added
 * together). A small table shows income, spent and money left per month, then the
 * total of all the chosen months, the monthly average (finished months with data
 * only) and the share of income saved. Then spending per category, each with its
 * total: cards with one labelled bar per month on phone, a table with month
 * headers and a Total column on web (cards in a grid when more than six months).
 * Arrows show the change from the month before. Categories with the most spending
 * over all the chosen months come first. No arrow is shown when the month before
 * had nothing to compare with. A month name in the totals table opens that month on Home.
 * A "Filter" button in the By category heading opens category chips (wrapped, never
 * scrolled sideways); choosing some shows only those categories, with the bars scaled
 * to them. The choice is page state only.
 *
 * @returns {JSX.Element} The compare page.
 */
const Compare = () => {
  const { active } = useAppearance();
  const { theme: mode } = useTheme();
  const tableRef = useRef<HTMLElement>(null);
  const tableGridRef = useRef<HTMLDivElement>(null);
  // Width of the page column (read from the totals card), to pick the table or the cards.
  const [areaRef, areaWidth] = useWidth();
  const olderColors =
    active === "christmas" ? MONTH_COLORS_CHRISTMAS[mode] : active === "forest" ? MONTH_COLORS_FOREST[mode] : active === "newyear" ? MONTH_COLORS_NEWYEAR[mode] : MONTH_COLORS;
  const { currentUser } = useAuth() as unknown as { currentUser: User | null };

  const [months, setMonths] = useState<string[]>(buildDefaultMonths);
  const [data, setData] = useState<Record<string, MonthData>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const { currencies } = useCurrencies();
  const [currency, setCurrency] = useState<string>(() => currencies[0]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [chosenCats, setChosenCats] = useState<string[]>([]);
  const filterButtons = useRef<Record<string, HTMLButtonElement | null>>({});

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

  // Adds months, keeping the list sorted oldest first, free of duplicates and within the limit.
  const addMonths = (list: string[]) => {
    setPickerOpen(false);
    const next = [...new Set([...months, ...list])].sort();
    if (next.length > MAX_MONTHS || next.length === months.length) return;
    setMonths(next);
  };

  // Shows only the given months (a range or a quick pick).
  const replaceMonths = (list: string[]) => {
    setPickerOpen(false);
    if (list.length === 0) return;
    setMonths([...new Set(list)].sort().slice(-MAX_MONTHS));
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

  // Currencies with any income or spending; if the chosen one has none, show the first that does.
  const used = usedCurrencies([...columns.map((c) => c.income), ...columns.map((c) => c.spent)]);
  const cur = used.includes(currency) ? currency : used[0] ?? currency;
  const hasData = used.length > 0;
  const options = shownCurrencies(...columns.map((c) => c.income), ...columns.map((c) => c.spent));

  // Totals over all the chosen months, in the chosen currency.
  const sum = (list: number[]) => list.reduce((x, y) => x + y, 0);
  const totalIncome = sum(columns.map((c) => c.income[cur] ?? 0));
  const totalSpent = sum(columns.map((c) => c.spent[cur] ?? 0));
  const totalLeft = totalIncome - totalSpent;
  const includesThisMonth = months.includes(thisMonth);
  // Monthly average: only finished months that have income or spending in this currency,
  // so empty months and the month still running do not pull it down.
  const avgIdx = months
    .map((m, i) => i)
    .filter(
      (i) =>
        months[i] < thisMonth &&
        ((columns[i].income[cur] ?? 0) >= 0.005 || (columns[i].spent[cur] ?? 0) >= 0.005)
    );
  const avgIncome = avgIdx.length ? sum(avgIdx.map((i) => columns[i].income[cur] ?? 0)) / avgIdx.length : 0;
  const avgSpent = avgIdx.length ? sum(avgIdx.map((i) => columns[i].spent[cur] ?? 0)) / avgIdx.length : 0;
  // Share of the income that was not spent; none without income.
  const savedPct = totalIncome >= 0.005 ? Math.round((totalLeft / totalIncome) * 100) : null;

  // Short month labels ("Nov"), with the year when the months span more than one year.
  const oneYear = new Set(months.map((m) => m.slice(0, 4))).size === 1;
  const label = (m: string) => (oneYear ? formatMonth(m, "short").split(" ")[0] : formatMonth(m, "short"));

  // Categories spent in this currency, most over all the chosen months first.
  const allCats = new Set(columns.flatMap((c) => Object.keys(c.byCategory)));
  const catRows = [...allCats]
    .map((cat) => {
      const values = columns.map((c) => c.byCategory[cat]?.[cur] ?? 0);
      return { cat, values, total: sum(values) };
    })
    .filter((r) => r.values.some((v) => v >= 0.005))
    .sort((a, b) => b.total - a.total || a.cat.localeCompare(b.cat));
  // Category filter: chosen categories that still have spending here; none chosen = all.
  const catNames = catRows.map((r) => r.cat);
  const activeCats = chosenCats.filter((c) => catNames.includes(c));
  const staleChoice = !loading && activeCats.length !== chosenCats.length;
  const shownRows = activeCats.length ? catRows.filter((r) => activeCats.includes(r.cat)) : catRows;
  // Drops chosen categories that no longer have spending (months or currency changed).
  useEffect(() => {
    if (staleChoice) setChosenCats(activeCats);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staleChoice]);
  // Phone, and web when the table would not fit (more than six months, or a narrow window):
  // one card per category, one labelled bar per month.
  const tableNeeds =
    TABLE_PADDING + TABLE_CATEGORY_COL + months.length * TABLE_MONTH_COL + (months.length > 1 ? TABLE_TOTAL_COL : 0);
  const useTable = months.length <= TABLE_MAX_MONTHS && (areaWidth === 0 || areaWidth >= tableNeeds);
  // Cards on web: as many per row as fit well.
  const cardCols = areaWidth >= 1100 ? "md:grid-cols-3" : areaWidth >= 760 ? "md:grid-cols-2" : "md:grid-cols-1";
  useStuckHeader(tableRef, tableGridRef, active === "forest" && useTable && !loading && catRows.length > 0);
  const maxValue = Math.max(0, ...shownRows.flatMap((r) => r.values));
  const barWidth = (v: number) => `${maxValue ? Math.round((v / maxValue) * 100) : 0}%`;

  const chips = (
    <div className="scrollbar-none -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:-mx-[18px] sm:px-[18px] md:mx-0 md:flex-wrap md:gap-2.5 md:overflow-visible md:px-0">
      {months.map((m, i) => (
        <span
          key={m}
          className="flex h-[46px] flex-none items-center gap-2 whitespace-nowrap rounded-full bg-card pl-4 pr-2 text-base font-semibold"
        >
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: monthColor(i, months.length, olderColors) }} />
          {formatMonth(m, "short")}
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
            className="order-first flex h-[46px] flex-none items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-dashed border-foreground px-[18px] text-base font-semibold disabled:opacity-40 md:order-none"
          >
            <Plus size={16} strokeWidth={2.2} />
            Add month
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={8}
            collisionPadding={12}
            className="z-50 w-[min(340px,calc(100vw-24px))] rounded-[26px] bg-card p-4 text-foreground shadow-panel"
          >
            <MonthRangePicker chosen={months} max={MAX_MONTHS} onAdd={addMonths} onReplace={replaceMonths} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );

  const summary = (
    <section ref={areaRef} className="xm-host rounded-[28px] bg-card px-4 py-4 md:rounded-[32px] md:px-[30px] md:py-[22px]">
      <FirSprays />
      <SnowCap seed={11} />
      <h2 className="sr-only">Totals per month, total of all months, and monthly average</h2>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center">
        <span />
        <span className="pb-2 pl-3 text-right text-[13px] font-semibold text-muted-foreground md:pl-10 md:text-sm">Income</span>
        <span className="pb-2 pl-3 text-right text-[13px] font-semibold text-muted-foreground md:pl-10 md:text-sm">Spent</span>
        <span className="pb-2 pl-3 text-right text-[13px] font-semibold text-muted-foreground md:pl-10 md:text-sm">Left</span>
        {months.map((m, i) => {
          const latest = i === months.length - 1;
          const spent = columns[i].spent[cur] ?? 0;
          const left = lefts[i][cur] ?? 0;
          return (
            <div key={m} className="contents">
              <span className={`flex min-h-[56px] items-center gap-2 border-t border-border text-[15px] font-bold md:text-base ${latest ? "text-month-newest" : ""}`}>
                <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: monthColor(i, months.length, olderColors) }} />
                <span className="flex min-w-0 flex-col md:flex-row md:items-baseline md:gap-1.5">
                  <Tip label={`Open ${formatMonth(m)} on Home`}>
                    <Link
                      to={`/?month=${m}`}
                      className="truncate underline-offset-4 hover:underline"
                    >
                      <span className="md:hidden">{label(m)}</span>
                      <span className="hidden md:inline">{formatMonth(m)}</span>
                    </Link>
                  </Tip>
                  {m === thisMonth ? <span className="text-[12px] font-medium text-muted-foreground md:text-base">so far</span> : null}
                </span>
              </span>
              <span className="flex min-h-[56px] items-center justify-end border-t border-border pl-3 text-[15px] font-semibold md:pl-10 md:text-base">
                <Money value={columns[i].income[cur] ?? 0} currency={cur} />
              </span>
              <span className="flex min-h-[56px] flex-col items-end justify-center border-t border-border pl-3 text-[15px] font-semibold md:pl-10 md:text-base">
                <Money value={spent} currency={cur} />
                {i > 0 && (columns[i - 1].spent[cur] ?? 0) >= 0.005 && <Delta diff={spent - (columns[i - 1].spent[cur] ?? 0)} currency={cur} className="text-[12px] md:text-[13px]" />}
              </span>
              <span className="flex min-h-[56px] items-center justify-end border-t border-border pl-3 text-[15px] font-bold md:pl-10 md:text-lg">
                <Money value={left} currency={cur} className={left < 0 ? "text-warn" : ""} />
              </span>
            </div>
          );
        })}
        {months.length > 1 && (
          <>
            <span className="flex min-h-[60px] flex-col justify-center border-t-2 border-foreground/80 text-[15px] font-bold md:flex-row md:items-center md:justify-start md:gap-1.5 md:text-base">
              Total
              <span className="text-[12px] font-medium text-muted-foreground md:text-sm">
                {months.length} months{includesThisMonth ? `, ${label(thisMonth)} so far` : ""}
              </span>
            </span>
            <span className="flex min-h-[60px] items-center justify-end border-t-2 border-foreground/80 pl-3 text-[15px] font-bold md:pl-10 md:text-base">
              <Money value={totalIncome} currency={cur} />
            </span>
            <span className="flex min-h-[60px] items-center justify-end border-t-2 border-foreground/80 pl-3 text-[15px] font-bold md:pl-10 md:text-base">
              <Money value={totalSpent} currency={cur} />
            </span>
            <span className="flex min-h-[60px] items-center justify-end border-t-2 border-foreground/80 pl-3 text-[15px] font-bold md:pl-10 md:text-lg">
              <Money value={totalLeft} currency={cur} className={totalLeft < 0 ? "text-warn" : ""} />
            </span>
          </>
        )}
        {avgIdx.length > 0 && (
          <>
            <span className="flex min-h-[52px] flex-col justify-center border-t border-border text-[15px] font-semibold md:flex-row md:items-center md:justify-start md:gap-1.5 md:text-base">
              <span className="md:hidden">Average</span>
              <span className="hidden md:inline">Monthly average</span>
              <span className="text-[12px] font-medium text-muted-foreground md:text-sm">
                of {avgIdx.length} {avgIdx.length === 1 ? "month" : "months"}
              </span>
            </span>
            <span className="flex min-h-[52px] items-center justify-end border-t border-border pl-3 text-[15px] font-semibold md:pl-10 md:text-base">
              <Money value={avgIncome} currency={cur} />
            </span>
            <span className="flex min-h-[52px] items-center justify-end border-t border-border pl-3 text-[15px] font-semibold md:pl-10 md:text-base">
              <Money value={avgSpent} currency={cur} />
            </span>
            <span className="flex min-h-[52px] items-center justify-end border-t border-border pl-3 text-[15px] font-semibold md:pl-10 md:text-base">
              <Money value={avgIncome - avgSpent} currency={cur} className={avgIncome - avgSpent < 0 ? "text-warn" : ""} />
            </span>
          </>
        )}
        {savedPct !== null && (
          <>
            <span className="xm-host col-span-3 flex min-h-[52px] items-center border-t border-border text-[15px] font-semibold md:text-base">
              Saved of income{months.length > 1 ? " (total)" : ""}
              <RowDeco seed="saved" kind="bells" />
            </span>
            <span
              className={`flex min-h-[52px] items-center justify-end border-t border-border pl-3 text-[15px] font-bold md:pl-10 md:text-lg ${savedPct < 0 ? "text-warn" : "text-good"}`}
            >
              {savedPct < 0 ? `−${-savedPct}%` : `${savedPct}%`}
            </span>
          </>
        )}
      </div>
    </section>
  );

  // Closes the chip panel and puts focus back on the Filter button that is showing.
  const closeFilter = () => {
    setFilterOpen(false);
    Object.values(filterButtons.current).find((b) => b?.offsetParent)?.focus();
  };

  // The By category heading with the Filter button, the "Showing N of M" line and the chips.
  // Drawn twice (phone cards and web table, one hidden by CSS), so ids get a suffix.
  const categoryTitle = (where: "cards" | "table") => {
    const inCard = where === "table";
    const panelId = `compare-cat-filter-${where}`;
    return (
      <div
        className={`@container flex flex-col gap-0.5 ${filterOpen ? "mb-3" : "mb-1"}`}
        onKeyDown={(e) => {
          if (e.key === "Escape" && filterOpen) {
            e.stopPropagation();
            closeFilter();
          }
        }}
      >
        <div className="flex items-center gap-3">
          <h2 data-photo-chip className="min-w-0 flex-1 whitespace-nowrap text-[21px] font-bold md:text-2xl">By category</h2>
          {/* The hint sits beside the title only when there is room; otherwise on its own line below. */}
          <span data-photo-chip className="hidden text-sm text-muted-foreground @[36rem]:inline">Arrow shows change from the month before</span>
          <CategoryFilterButton
            open={filterOpen}
            count={activeCats.length}
            panelId={panelId}
            inCard={inCard}
            buttonRef={(el) => {
              filterButtons.current[where] = el;
            }}
            onToggle={() => setFilterOpen((o) => !o)}
          />
        </div>
        <span data-photo-chip className="text-sm text-muted-foreground @[36rem]:hidden">Arrow shows change from the month before</span>
        {activeCats.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Showing {activeCats.length} of {catRows.length} categories ·{" "}
            <button type="button" onClick={() => setChosenCats([])} className="font-semibold text-link underline-offset-4 hover:underline">
              Show all
            </button>
          </p>
        )}
        {filterOpen && (
          <CategoryFilterPanel
            id={panelId}
            categories={catNames}
            selected={activeCats}
            inCard={inCard}
            onChange={setChosenCats}
          />
        )}
      </div>
    );
  };

  const categoryCardsPhone = (
    <section className={`flex flex-col gap-3 ${useTable ? "md:hidden" : `md:grid md:gap-4 ${cardCols}`}`}>
      <div className="px-1 md:col-span-full">{categoryTitle("cards")}</div>
      {shownRows.map((row, r) => (
        <article key={row.cat} className="xm-host rounded-[24px] bg-card px-4 py-3.5 md:rounded-[28px] md:px-5 md:py-4">
          <FirSprays />
          {r === 0 && <SnowCap seed={23} />}
          <div className="xm-host mb-2 flex items-center gap-2.5">
            <RowDeco seed={`cmp-${row.cat}`} />
            <CategoryIcon category={row.cat} size={34} />
            <h3 className="min-w-0 flex-1 truncate text-base font-bold">{row.cat}</h3>
            {months.length > 1 && (
              <span className="flex flex-none flex-col items-end leading-tight">
                <span className="text-[11px] font-semibold text-muted-foreground">Total</span>
                <Money value={row.total} currency={cur} className="text-base font-bold" />
              </span>
            )}
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1.5">
            {row.values.map((v, i) => (
              <div key={months[i]} className="contents">
                <span className={`w-[44px] text-[13px] font-semibold ${i === months.length - 1 ? "text-month-newest" : "text-muted-foreground"} ${oneYear ? "" : "w-[68px]"}`}>
                  {label(months[i])}
                </span>
                <div data-bar-track className="h-2.5 rounded-full bg-panel">
                  <div className="h-full rounded-full" style={{ width: barWidth(v), background: monthColor(i, months.length, olderColors) }} />
                </div>
                <span className="flex min-w-[96px] items-baseline justify-end gap-1.5 text-[15px] font-bold">
                  {i > 0 && row.values[i - 1] >= 0.005 && <Delta diff={v - row.values[i - 1]} currency={cur} className="text-[11px]" />}
                  <Money value={v} currency={cur} />
                </span>
              </div>
            ))}
          </div>
          {r === shownRows.length - 1 && <Garland />}
        </article>
      ))}
    </section>
  );

  // Web: a table with the month names on top (the header stays visible while scrolling).
  // The page scrolls inside <main>, which has 32px padding at the top, so a header stuck at
  // top-0 would leave a 32px gap above it where rows show through. Instead the header
  // sticks at -32px and has 32px of card-colored padding on top that fills that gap
  // (the matching -32px margin keeps it in the same place when not stuck).
  const categoryTableWeb = (
    <section ref={tableRef} className="xm-host hidden rounded-[32px] bg-card px-[30px] pb-3 pt-[22px] md:block">
      <FirSprays />
      <SnowCap seed={23} />
      {/* Drawn above the header's top padding, which reaches up behind the title. */}
      <div className="relative z-20">{categoryTitle("table")}</div>
      <div
        ref={tableGridRef}
        className="grid items-center"
        style={{
          gridTemplateColumns: `minmax(150px, 220px) repeat(${months.length}, minmax(0, 1fr))${months.length > 1 ? " minmax(96px, auto)" : ""}`,
        }}
      >
        <span className="sticky -top-8 z-10 -mt-8 h-[80px] border-b border-border bg-card pt-8" />
        {months.map((m, i) => (
          <span
            key={m}
            className={`sticky -top-8 z-10 -mt-8 flex h-[80px] items-center justify-end gap-2 whitespace-nowrap border-b border-border bg-card pl-4 pt-8 text-[15px] font-bold ${i === months.length - 1 ? "text-month-newest" : ""}`}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: monthColor(i, months.length, olderColors) }} />
            {formatMonth(m, "short")}
          </span>
        ))}
        {months.length > 1 && (
          <span className="sticky -top-8 z-10 -mt-8 flex h-[80px] items-center justify-end border-b border-border bg-card pl-6 pt-8 text-[15px] font-bold">
            Total
          </span>
        )}
        {shownRows.map((row, r) => (
          <div key={row.cat} className="contents">
            <span className={`flex h-[64px] items-center gap-2.5 text-base font-semibold ${r > 0 ? "border-t border-border" : ""}`}>
              <CategoryIcon category={row.cat} size={34} />
              <span className="truncate">{row.cat}</span>
            </span>
            {row.values.map((v, i) => (
              <div key={months[i]} className={`@container flex h-[64px] flex-col justify-center gap-1.5 pl-4 lg:pl-6 ${r > 0 ? "border-t border-border" : ""}`}>
                {/* The change arrow sits beside the amount when the column is wide enough, above it otherwise. */}
                <div className="flex flex-col items-end @[11.5rem]:flex-row @[11.5rem]:items-baseline @[11.5rem]:justify-end @[11.5rem]:gap-2">
                  {i > 0 && row.values[i - 1] >= 0.005 && <Delta diff={v - row.values[i - 1]} currency={cur} className="leading-tight" />}
                  <Money value={v} currency={cur} className="text-[15px] font-bold" />
                </div>
                <div data-bar-track className="h-2 rounded-full bg-panel">
                  <div className="ml-auto h-full rounded-full" style={{ width: barWidth(v), background: monthColor(i, months.length, olderColors) }} />
                </div>
              </div>
            ))}
            {months.length > 1 && (
              <span className={`flex h-[64px] items-center justify-end pl-6 ${r > 0 ? "border-t border-border" : ""}`}>
                <Money value={row.total} currency={cur} className="text-[16px] font-bold" />
              </span>
            )}
          </div>
        ))}
      </div>
      {shownRows.length > 0 && <Garland />}
    </section>
  );

  const noCategories = (
    <section className="rounded-[28px] bg-card py-10 text-center text-[15px] text-muted-foreground md:rounded-[32px]">
      No spending in {currencySymbol(cur)} in these months.
    </section>
  );

  return (
    <>
      <TopBar title="Compare months" hideAddButton controls={chips} />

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
            {options.length > 1 && <CurrencySwitch value={cur} options={options} used={used} onChange={setCurrency} />}
            {summary}
            {catRows.length === 0 ? (
              noCategories
            ) : (
              <>
                {categoryCardsPhone}
                {useTable && categoryTableWeb}
              </>
            )}
          </>
        )
      )}
    </>
  );
};

export default Compare;
