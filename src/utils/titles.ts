import { currencyCode } from "@/utils/money";

/** The fields of an expense that title grouping needs. */
export interface TitledRecord {
  id: string;
  date: string;
  name: string;
  amount: number | string;
  currency: string;
  category: string;
  active?: boolean;
}

/** One title inside a category: every expense whose name means the same. */
export interface TitleGroup<T extends TitledRecord = TitledRecord> {
  /** Grouping key (trimmed, single spaces, lower case). */
  key: string;
  /** Spelling to show: the most used one, ties go to the latest. */
  name: string;
  /** Total of the counted expenses. */
  total: number;
  /** How many counted expenses. */
  count: number;
  /** Every expense under this title, counted or not. */
  items: T[];
}

/**
 * titleKey
 *
 * The key that decides which expenses share a title: the name trimmed, inner
 * spaces collapsed to one and in lower case, so "Lunch  near office " and
 * "lunch near office" are the same title. An empty name counts as the category
 * name (saving does the same).
 *
 * @param {string | undefined} name - The expense name.
 * @param {string} category - The expense category, used when the name is empty.
 * @returns {string} The grouping key.
 */
export function titleKey(name: string | undefined, category: string): string {
  const clean = (name ?? "").trim().replace(/\s+/g, " ");
  return (clean || category).toLowerCase();
}

/**
 * groupTitles
 *
 * Groups expenses of one category (and one currency, chosen by the caller) by
 * title. Totals and counts include counted expenses only (active !== false);
 * `items` keeps them all. Sorted by total, biggest first, then by count.
 *
 * @param {T[]} records - Expenses of one category and currency.
 * @returns {TitleGroup<T>[]} The titles, biggest first.
 */
export function groupTitles<T extends TitledRecord>(records: T[]): TitleGroup<T>[] {
  const groups = new Map<string, TitleGroup<T> & { spellings: Map<string, { n: number; last: string }> }>();
  for (const r of records) {
    const key = titleKey(r.name, r.category);
    let g = groups.get(key);
    if (!g) {
      g = { key, name: "", total: 0, count: 0, items: [], spellings: new Map() };
      groups.set(key, g);
    }
    g.items.push(r);
    const spelling = (r.name ?? "").trim().replace(/\s+/g, " ") || r.category;
    const order = `${r.date}/${r.id}`;
    const s = g.spellings.get(spelling);
    if (s) {
      s.n++;
      if (order > s.last) s.last = order;
    } else g.spellings.set(spelling, { n: 1, last: order });
    if (r.active === false) continue;
    const amount = Number(r.amount);
    g.total += Number.isFinite(amount) ? amount : 0;
    g.count++;
  }
  return [...groups.values()]
    .map(({ spellings, ...g }) => {
      const best = [...spellings.entries()].sort((a, b) => b[1].n - a[1].n || (a[1].last < b[1].last ? 1 : -1))[0];
      return { ...g, name: best[0] };
    })
    .sort((a, b) => b.total - a.total || b.count - a.count);
}

/** Spending of one category in one currency, with its biggest title. */
export interface CategoryTop<T extends TitledRecord = TitledRecord> {
  category: string;
  /** Total of the counted expenses. */
  total: number;
  /** The title with the most spending. */
  top: TitleGroup<T>;
}

/**
 * topTitlesByCategory
 *
 * For each category with counted spending in a currency, its total and its
 * biggest title. Sorted by category total, biggest first.
 *
 * @param {T[]} records - Expenses of a period.
 * @param {string} currency - Currency code; other currencies are left out.
 * @returns {CategoryTop<T>[]} One entry per category.
 */
export function topTitlesByCategory<T extends TitledRecord>(records: T[], currency: string): CategoryTop<T>[] {
  const byCat = new Map<string, T[]>();
  for (const r of records) {
    if (r.active === false || currencyCode(r.currency) !== currency) continue;
    const cat = r.category || "Others";
    const list = byCat.get(cat) ?? [];
    list.push(r);
    byCat.set(cat, list);
  }
  const out: CategoryTop<T>[] = [];
  for (const [category, list] of byCat) {
    const titles = groupTitles(list);
    const total = titles.reduce((s, t) => s + t.total, 0);
    if (total >= 0.005) out.push({ category, total, top: titles[0] });
  }
  return out.sort((a, b) => b.total - a.total);
}

/**
 * spendingPath
 *
 * Link to the spending page of a category (or of one title in it) for a period
 * and currency, e.g. "/spending/Dining%20Out?from=2026-12&to=2026-12&cur=USD".
 *
 * @param {string} category - Category name.
 * @param {{ from: string; to: string; cur: string }} period - Months (YYYY-MM) and currency code.
 * @param {string} [title] - A title name, to open the title page instead.
 * @returns {string} The path with its query string.
 */
export function spendingPath(category: string, period: { from: string; to: string; cur: string }, title?: string): string {
  const q = new URLSearchParams();
  if (title !== undefined) q.set("name", title);
  q.set("from", period.from);
  q.set("to", period.to);
  q.set("cur", period.cur);
  return `/spending/${encodeURIComponent(category)}${title !== undefined ? "/title" : ""}?${q.toString()}`;
}
