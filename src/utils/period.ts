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

const DAY_NAMES_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_NAMES_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/**
 * formatDay
 *
 * Formats a YYYY-MM-DD date in one of the app's styles:
 * "short" → "21 Dec"; "medium" → "Mon, 21 Dec"; "full" → "Mon, 21 Dec 2026";
 * "weekday" → "Monday"; "dayMonth" → "21 December"; "long" → "Monday, 21 December".
 *
 * @param {string} key - YYYY-MM-DD.
 * @param {"short" | "medium" | "full" | "weekday" | "dayMonth" | "long"} style - Output style.
 * @returns {string} The formatted date.
 */
export function formatDay(
  key: string,
  style: "short" | "medium" | "full" | "weekday" | "dayMonth" | "long"
): string {
  const d = parseDateKey(key);
  const day = d.getDate();
  const ms = MONTHS_SHORT[d.getMonth()];
  switch (style) {
    case "short":
      return `${day} ${ms}`;
    case "medium":
      return `${DAY_NAMES_SHORT[d.getDay()]}, ${day} ${ms}`;
    case "full":
      return `${DAY_NAMES_SHORT[d.getDay()]}, ${day} ${ms} ${d.getFullYear()}`;
    case "weekday":
      return DAY_NAMES_LONG[d.getDay()];
    case "dayMonth":
      return `${day} ${MONTHS_LONG[d.getMonth()]}`;
    case "long":
      return `${DAY_NAMES_LONG[d.getDay()]}, ${day} ${MONTHS_LONG[d.getMonth()]}`;
  }
}

/**
 * formatMonth
 *
 * Formats a YYYY-MM month as "December 2026" ("long"), "Dec 2026" ("short") or "December" ("name").
 *
 * @param {string} month - YYYY-MM.
 * @param {"long" | "short" | "name"} [style] - Output style; defaults to "long".
 * @returns {string} The formatted month.
 */
export function formatMonth(month: string, style: "long" | "short" | "name" = "long"): string {
  const [y, m] = month.split("-").map(Number);
  if (style === "name") return MONTHS_LONG[m - 1];
  return `${style === "short" ? MONTHS_SHORT[m - 1] : MONTHS_LONG[m - 1]} ${y}`;
}

/**
 * formatMonthRange
 *
 * Short label for a run of months: "Nov 2026" for one month, "Jul – Dec 2026"
 * in one year, "Nov 2025 – Feb 2026" across years.
 *
 * @param {string} from - First month, YYYY-MM.
 * @param {string} to - Last month, YYYY-MM.
 * @returns {string} The label.
 */
export function formatMonthRange(from: string, to: string): string {
  if (from === to) return formatMonth(from, "short");
  if (from.slice(0, 4) === to.slice(0, 4)) return `${MONTHS_SHORT[Number(from.slice(5)) - 1]} – ${formatMonth(to, "short")}`;
  return `${formatMonth(from, "short")} – ${formatMonth(to, "short")}`;
}

/**
 * shiftDay
 *
 * Moves a YYYY-MM-DD date by a number of days.
 *
 * @param {string} key - YYYY-MM-DD.
 * @param {number} days - Days to move (negative = back).
 * @returns {string} The new YYYY-MM-DD date.
 */
export function shiftDay(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

/**
 * shiftMonth
 *
 * Moves a YYYY-MM month by a number of months.
 *
 * @param {string} month - YYYY-MM.
 * @param {number} months - Months to move (negative = back).
 * @returns {string} The new YYYY-MM month.
 */
export function shiftMonth(month: string, months: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + months, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * todayKey
 *
 * Today's date as YYYY-MM-DD (local time).
 *
 * @returns {string} Today.
 */
export function todayKey(): string {
  return toDateKey(new Date());
}
