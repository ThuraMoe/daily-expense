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
