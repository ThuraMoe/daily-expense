/** Currencies the app supports, in display order ($ first). */
export const CURRENCIES = ["$", "៛", "Ks"] as const;

/** A total per currency, e.g. { "$": 350.5, "៛": 9000, "Ks": 5000 }. */
export type CurrencyTotals = Record<string, number>;

/** The fields the helpers read from an expense or income record. */
export interface MoneyRecord {
  amount?: number | string;
  currency?: string;
  category?: string;
  active?: boolean;
}

/**
 * emptyTotals
 *
 * Returns a totals object with every supported currency set to 0.
 *
 * @returns {CurrencyTotals} Totals with "$", "៛" and "Ks" all at 0.
 */
export function emptyTotals(): CurrencyTotals {
  const totals: CurrencyTotals = {};
  for (const c of CURRENCIES) totals[c] = 0;
  return totals;
}

/**
 * toAmount
 *
 * Turns a stored amount (number or string) into a number. Invalid values become 0.
 *
 * @param {number | string | undefined} amount - The stored amount.
 * @returns {number} The amount as a number.
 */
function toAmount(amount: number | string | undefined): number {
  const n = Number(amount);
  return Number.isFinite(n) ? n : 0;
}

/**
 * sumByCurrency
 *
 * Adds up records per currency. Skips records where active is false.
 * A record without a currency counts as "$".
 *
 * @param {MoneyRecord[]} records - Expense or income records.
 * @returns {CurrencyTotals} Total per currency; all supported currencies are always present.
 */
export function sumByCurrency(records: MoneyRecord[]): CurrencyTotals {
  const totals = emptyTotals();
  for (const r of records) {
    if (r.active === false) continue;
    const currency = r.currency || "$";
    totals[currency] = (totals[currency] ?? 0) + toAmount(r.amount);
  }
  return totals;
}

/**
 * sumByCategoryAndCurrency
 *
 * Adds up records per category, and inside each category per currency.
 * Skips records where active is false. A record without a currency counts as "$".
 *
 * @param {MoneyRecord[]} records - Expense records.
 * @returns {Record<string, CurrencyTotals>} Category name → total per currency.
 */
export function sumByCategoryAndCurrency(
  records: MoneyRecord[]
): Record<string, CurrencyTotals> {
  const result: Record<string, CurrencyTotals> = {};
  for (const r of records) {
    if (r.active === false) continue;
    const category = r.category || "Others";
    const currency = r.currency || "$";
    const totals = (result[category] ??= emptyTotals());
    totals[currency] = (totals[currency] ?? 0) + toAmount(r.amount);
  }
  return result;
}

/**
 * formatMoney
 *
 * Formats one amount with its currency symbol, e.g. "$1,234.50", "៛9,000", "Ks5,000".
 * "$" shows two decimals; "៛" and "Ks" show decimals only when the amount has them.
 *
 * @param {number} amount - The amount.
 * @param {string} currency - Currency symbol.
 * @returns {string} The formatted amount.
 */
export function formatMoney(amount: number, currency: string): string {
  const isDollar = currency === "$";
  const sign = amount < 0 ? "-" : "";
  const text = Math.abs(amount).toLocaleString("en-US", {
    minimumFractionDigits: isDollar ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${sign}${currency}${text}`;
}

/**
 * formatTotals
 *
 * Formats a totals object as one line, showing only currencies that are not zero,
 * e.g. "$350.50 · ៛9,000 · Ks5,000". Returns "–" when every currency is zero.
 *
 * @param {CurrencyTotals} totals - Total per currency.
 * @returns {string} The formatted line.
 */
export function formatTotals(totals: CurrencyTotals): string {
  const parts = orderedCurrencies(totals)
    .filter((c) => Math.abs(totals[c]) >= 0.005)
    .map((c) => formatMoney(totals[c], c));
  return parts.length > 0 ? parts.join(" · ") : "–";
}

/**
 * orderedCurrencies
 *
 * Lists the currencies in a totals object in display order:
 * the supported ones first ($, ៛, Ks), then any others.
 *
 * @param {CurrencyTotals} totals - Total per currency.
 * @returns {string[]} Currency symbols in display order.
 */
export function orderedCurrencies(totals: CurrencyTotals): string[] {
  const known: string[] = [...CURRENCIES];
  const extra = Object.keys(totals).filter((c) => !known.includes(c));
  return [...known, ...extra];
}

/**
 * hasAnyAmount
 *
 * Tells whether any currency in a totals object is not zero.
 *
 * @param {CurrencyTotals} totals - Total per currency.
 * @returns {boolean} True when at least one currency has an amount.
 */
export function hasAnyAmount(totals: CurrencyTotals): boolean {
  return Object.values(totals).some((n) => Math.abs(n) >= 0.005);
}

/**
 * compareTotals
 *
 * Sort helper for totals objects: bigger "$" first, then bigger "៛", then bigger "Ks".
 * Currencies are never added together.
 *
 * @param {CurrencyTotals} a - First totals.
 * @param {CurrencyTotals} b - Second totals.
 * @returns {number} Negative when a should come first.
 */
export function compareTotals(a: CurrencyTotals, b: CurrencyTotals): number {
  for (const c of CURRENCIES) {
    const diff = (b[c] ?? 0) - (a[c] ?? 0);
    if (Math.abs(diff) >= 0.005) return diff;
  }
  return 0;
}

/**
 * divideTotals
 *
 * Divides every currency in a totals object by the same number.
 *
 * @param {CurrencyTotals} totals - Total per currency.
 * @param {number} by - The divisor; 0 or less returns all zeros.
 * @returns {CurrencyTotals} The divided totals.
 */
export function divideTotals(totals: CurrencyTotals, by: number): CurrencyTotals {
  const out = emptyTotals();
  for (const [c, n] of Object.entries(totals)) out[c] = by > 0 ? n / by : 0;
  return out;
}

/** Local storage key for the last currency used in the add panels. */
const LAST_CURRENCY_KEY = "lastCurrency";

/**
 * getLastCurrency
 *
 * Reads the last currency the user picked in an add panel. Falls back to "$".
 *
 * @returns {string} A supported currency symbol.
 */
export function getLastCurrency(): string {
  try {
    const saved = localStorage.getItem(LAST_CURRENCY_KEY);
    if (saved && (CURRENCIES as readonly string[]).includes(saved)) return saved;
  } catch {
    // localStorage can be unavailable (private mode); fall back to "$".
  }
  return "$";
}

/**
 * saveLastCurrency
 *
 * Remembers the currency the user just used, so the next add starts with it.
 *
 * @param {string} currency - Currency symbol.
 */
export function saveLastCurrency(currency: string): void {
  try {
    localStorage.setItem(LAST_CURRENCY_KEY, currency);
  } catch {
    // Ignore: remembering the currency is a convenience only.
  }
}
