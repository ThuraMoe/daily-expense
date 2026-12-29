/*
 * Money helpers. Every currency is an ISO 4217 code ("USD", "KHR", "THB" …).
 * Records saved before 2026-12-25 hold a symbol instead ("$", "៛", "Ks");
 * `currencyCode` turns those into codes, so old and new records add up together.
 */
import { appStorage } from "@/demo/mode";

/** Currencies that were built in before the user could choose (old records use their symbols). */
export const LEGACY_CURRENCIES = ["USD", "KHR", "MMK"];

/** How many currencies can be in use at the same time. */
export const MAX_CURRENCIES = 3;

/** Old stored symbols → codes. */
const LEGACY_SYMBOLS: Record<string, string> = { $: "USD", "៛": "KHR", Ks: "MMK" };

/** Symbols kept as the app always showed them. */
const SYMBOL_OVERRIDES: Record<string, string> = { USD: "$", KHR: "៛", MMK: "Ks" };

/** Narrow symbols several currencies share, and the currency that keeps the bare symbol. */
const SHARED_SYMBOL_OWNER: Record<string, string> = { $: "USD", "¥": "JPY", "£": "GBP", kr: "SEK", R: "ZAR" };

/** Currencies whose amounts often have no cents: decimals show only when the amount has them. */
const LOOSE_DECIMALS = new Set(["KHR", "MMK"]);

/** A total per currency, e.g. { USD: 350.5, KHR: 9000 }. */
export type CurrencyTotals = Record<string, number>;

/** The fields the helpers read from an expense or income record. */
export interface MoneyRecord {
  amount?: number | string;
  currency?: string;
  category?: string;
  active?: boolean;
}

// The user's currencies, in their order (set by CurrencyProvider). Totals always hold these.
let active: string[] = [...LEGACY_CURRENCIES];

/**
 * setActiveCurrencies
 *
 * Tells the helpers which currencies the user has chosen (called by CurrencyProvider).
 *
 * @param {string[]} codes - Currency codes in the user's order.
 */
export function setActiveCurrencies(codes: string[]): void {
  active = codes.length > 0 ? [...codes] : [...LEGACY_CURRENCIES];
}

/**
 * currencyCode
 *
 * Turns a stored currency into its code: "$" → "USD", "៛" → "KHR", "Ks" → "MMK",
 * a code stays as it is, and nothing at all counts as "USD" (as before).
 *
 * @param {string | undefined} raw - The stored value.
 * @returns {string} An ISO currency code.
 */
export function currencyCode(raw: string | undefined | null): string {
  if (!raw) return "USD";
  return LEGACY_SYMBOLS[raw] ?? raw.trim().toUpperCase();
}

const symbolCache = new Map<string, string>();

/**
 * currencySymbol
 *
 * The sign shown before an amount: "$", "៛", "Ks", "฿", "€" … A sign several
 * currencies share is kept for the best-known one only; the others get their
 * longer sign ("A$", "CA$") or their code ("SGD").
 *
 * @param {string} code - Currency code (or an old symbol).
 * @returns {string} The sign.
 */
export function currencySymbol(code: string): string {
  const c = currencyCode(code);
  const hit = symbolCache.get(c);
  if (hit) return hit;
  let sign = SYMBOL_OVERRIDES[c];
  if (!sign) {
    const part = (display: "narrowSymbol" | "symbol") => {
      try {
        return (
          new Intl.NumberFormat("en-US", { style: "currency", currency: c, currencyDisplay: display })
            .formatToParts(1)
            .find((p) => p.type === "currency")?.value ?? c
        );
      } catch {
        return c;
      }
    };
    const narrow = part("narrowSymbol");
    const owner = SHARED_SYMBOL_OWNER[narrow];
    sign = owner && owner !== c ? part("symbol") : narrow;
  }
  symbolCache.set(c, sign);
  return sign;
}

/**
 * currencyName
 *
 * The currency's English name, e.g. "US Dollar", "Cambodian Riel", "Thai Baht".
 *
 * @param {string} code - Currency code.
 * @returns {string} The name (the code itself if the browser has no name).
 */
export function currencyName(code: string): string {
  const c = currencyCode(code);
  try {
    return new Intl.DisplayNames(["en"], { type: "currency" }).of(c) ?? c;
  } catch {
    return c;
  }
}

/**
 * allCurrencies
 *
 * Every currency the browser knows (about 160), for the "Add currency" list.
 *
 * @returns {string[]} Currency codes A–Z.
 */
export function allCurrencies(): string[] {
  try {
    return Intl.supportedValuesOf("currency").filter((c) => currencyName(c) !== c);
  } catch {
    return ["USD", "EUR", "GBP", "JPY", "CNY", "THB", "SGD", "KHR", "MMK", "VND", "LAK", "MYR", "IDR", "PHP", "INR", "KRW", "AUD", "CAD"];
  }
}

/**
 * emptyTotals
 *
 * Returns a totals object with each of the user's currencies set to 0.
 *
 * @returns {CurrencyTotals} Totals with every chosen currency at 0.
 */
export function emptyTotals(): CurrencyTotals {
  const totals: CurrencyTotals = {};
  for (const c of active) totals[c] = 0;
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
 * Adds up records per currency code. Skips records where active is false.
 *
 * @param {MoneyRecord[]} records - Expense or income records.
 * @returns {CurrencyTotals} Total per currency; the user's currencies are always present.
 */
export function sumByCurrency(records: MoneyRecord[]): CurrencyTotals {
  const totals = emptyTotals();
  for (const r of records) {
    if (r.active === false) continue;
    const currency = currencyCode(r.currency);
    totals[currency] = (totals[currency] ?? 0) + toAmount(r.amount);
  }
  return totals;
}

/**
 * sumByCategoryAndCurrency
 *
 * Adds up records per category, and inside each category per currency code.
 * Skips records where active is false.
 *
 * @param {MoneyRecord[]} records - Expense records.
 * @returns {Record<string, CurrencyTotals>} Category name → total per currency.
 */
export function sumByCategoryAndCurrency(records: MoneyRecord[]): Record<string, CurrencyTotals> {
  const result: Record<string, CurrencyTotals> = {};
  for (const r of records) {
    if (r.active === false) continue;
    const category = r.category || "Others";
    const currency = currencyCode(r.currency);
    const totals = (result[category] ??= emptyTotals());
    totals[currency] = (totals[currency] ?? 0) + toAmount(r.amount);
  }
  return result;
}

/**
 * formatMoney
 *
 * Formats one amount with its sign, e.g. "$1,234.50", "៛9,000", "Ks5,000", "฿120.00",
 * "SGD 12.00". Decimals follow the currency (none for ¥ or ₫; "៛" and "Ks" only
 * when the amount has them).
 *
 * @param {number} amount - The amount.
 * @param {string} currency - Currency code (an old symbol works too).
 * @returns {string} The formatted amount.
 */
export function formatMoney(amount: number, currency: string): string {
  const c = currencyCode(currency);
  let digits = 2;
  try {
    digits = new Intl.NumberFormat("en-US", { style: "currency", currency: c }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    // Unknown code: two decimals.
  }
  const loose = LOOSE_DECIMALS.has(c);
  const text = Math.abs(amount).toLocaleString("en-US", {
    minimumFractionDigits: loose ? 0 : digits,
    maximumFractionDigits: loose ? 2 : digits,
  });
  const sign = currencySymbol(c);
  // A sign that is a plain code ("SGD") gets a space; "$", "Ks", "A$" do not.
  const gap = /^[A-Z]{3}$/.test(sign) ? " " : "";
  return `${amount < 0 ? "-" : ""}${sign}${gap}${text}`;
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
    .filter((c) => Math.abs(totals[c] ?? 0) >= 0.005)
    .map((c) => formatMoney(totals[c], c));
  return parts.length > 0 ? parts.join(" · ") : "–";
}

/**
 * orderedCurrencies
 *
 * Lists the currencies in a totals object in display order: the user's currencies
 * first (in their order), then any others.
 *
 * @param {CurrencyTotals} totals - Total per currency.
 * @returns {string[]} Currency codes in display order.
 */
export function orderedCurrencies(totals: CurrencyTotals): string[] {
  const extra = Object.keys(totals).filter((c) => !active.includes(c));
  return [...active, ...extra];
}

/**
 * shownCurrencies
 *
 * The currencies to show for a period: the user's currencies, plus any other one
 * that has money in it (so a removed currency's spending never disappears).
 *
 * @param {CurrencyTotals[]} totalsList - Totals of the period (spending, income …).
 * @returns {string[]} Currency codes in display order.
 */
export function shownCurrencies(...totalsList: CurrencyTotals[]): string[] {
  const extra = new Set<string>();
  for (const t of totalsList)
    for (const [c, n] of Object.entries(t)) if (!active.includes(c) && Math.abs(n) >= 0.005) extra.add(c);
  return [...active, ...extra];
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
 * Sort helper for totals objects: bigger amount in the first currency first, then
 * the next currency, and so on. Currencies are never added together.
 *
 * @param {CurrencyTotals} a - First totals.
 * @param {CurrencyTotals} b - Second totals.
 * @returns {number} Negative when a should come first.
 */
export function compareTotals(a: CurrencyTotals, b: CurrencyTotals): number {
  for (const c of orderedCurrencies({ ...a, ...b })) {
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
 * Reads the last currency the user picked in an add panel. Falls back to the
 * user's first currency when there is none or it is no longer chosen.
 *
 * @returns {string} A currency code.
 */
export function getLastCurrency(): string {
  try {
    const saved = appStorage.getItem(LAST_CURRENCY_KEY);
    if (saved && active.includes(currencyCode(saved))) return currencyCode(saved);
  } catch {
    // localStorage can be unavailable (private mode).
  }
  return active[0] ?? "USD";
}

/**
 * saveLastCurrency
 *
 * Remembers the currency the user just used, so the next add starts with it.
 *
 * @param {string} currency - Currency code.
 */
export function saveLastCurrency(currency: string): void {
  try {
    appStorage.setItem(LAST_CURRENCY_KEY, currencyCode(currency));
  } catch {
    // Ignore: remembering the currency is a convenience only.
  }
}
