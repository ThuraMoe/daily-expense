import type { DateFilter } from "@/components/DateFilter/types";

/**
 * toDateKey
 *
 * Builds a YYYY-MM-DD string from a Date using local time.
 *
 * @param {Date} d - The date.
 * @returns {string} YYYY-MM-DD string.
 */
export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

/**
 * parseDateKey
 *
 * Turns a YYYY-MM-DD string into a local Date (no time-zone shift).
 *
 * @param {string} key - YYYY-MM-DD string.
 * @returns {Date} The local date.
 */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/**
 * daysInMonth
 *
 * Number of days in a month.
 *
 * @param {number} year - Full year.
 * @param {number} month - Month 1-12.
 * @returns {number} Days in that month.
 */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * daysBetween
 *
 * Counts the days from start to end, both included.
 *
 * @param {string} start - YYYY-MM-DD.
 * @param {string} end - YYYY-MM-DD.
 * @returns {number} Number of days (at least 1).
 */
export function daysBetween(start: string, end: string): number {
  const ms = parseDateKey(end).getTime() - parseDateKey(start).getTime();
  return Math.max(1, Math.round(ms / 86400000) + 1);
}

/**
 * daysForAverage
 *
 * Number of days to divide by for "average per day" in a period:
 * past month = days in that month; current month = days so far;
 * past year = days in that year; current year = days so far;
 * range = days in the range; a single day = no average (null).
 *
 * @param {DateFilter} filter - The selected period.
 * @param {Date} [now] - Today (for testing); defaults to the current date.
 * @returns {number | null} Days to divide by, or null when no average applies.
 */
export function daysForAverage(filter: DateFilter, now: Date = new Date()): number | null {
  const today = toDateKey(now);

  if (filter.mode === "monthly" && filter.month) {
    const [y, m] = filter.month.split("-").map(Number);
    const isCurrent = y === now.getFullYear() && m === now.getMonth() + 1;
    if (isCurrent) return now.getDate();
    if (filter.month > today.slice(0, 7)) return null;
    return daysInMonth(y, m);
  }

  if (filter.mode === "yearly" && filter.year) {
    const y = filter.year;
    if (y === now.getFullYear()) return daysBetween(`${y}-01-01`, today);
    if (y > now.getFullYear()) return null;
    return daysBetween(`${y}-01-01`, `${y}-12-31`);
  }

  if (filter.mode === "range" && filter.rangeStart && filter.rangeEnd) {
    return daysBetween(filter.rangeStart, filter.rangeEnd);
  }

  return null;
}

/**
 * previousMonthSameDays
 *
 * For a month, returns the matching day range of the month before it:
 * day 1 to the same day number (capped at the length of that month).
 * Used for fair "vs last month" comparisons.
 *
 * @param {string} month - YYYY-MM of the current period.
 * @param {number} uptoDay - Last day number to include (e.g. today's day).
 * @returns {{ start: string; end: string; month: string; endDay: number }} The range in the previous month.
 */
export function previousMonthSameDays(
  month: string,
  uptoDay: number
): { start: string; end: string; month: string; endDay: number } {
  const [y, m] = month.split("-").map(Number);
  const prev = new Date(y, m - 2, 1);
  const py = prev.getFullYear();
  const pm = prev.getMonth() + 1;
  const endDay = Math.min(uptoDay, daysInMonth(py, pm));
  const prevMonth = `${py}-${String(pm).padStart(2, "0")}`;
  return {
    start: `${prevMonth}-01`,
    end: `${prevMonth}-${String(endDay).padStart(2, "0")}`,
    month: prevMonth,
    endDay,
  };
}
