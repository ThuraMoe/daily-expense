import { useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";

import { getTodayParts, MONTH_NAMES } from "@/components/DateFilter/types";
import { formatMonth } from "@/utils/period";

export interface MonthRangePickerProps {
  /** Months already on the page (YYYY-MM). */
  chosen: string[];
  /** Most months the page can show. */
  max: number;
  /** Adds these months to the ones already chosen. */
  onAdd: (months: string[]) => void;
  /** Shows only these months (replaces the chosen ones). */
  onReplace: (months: string[]) => void;
  /**
   * Pick mode (Home): the page shows one period, so there is nothing to add to.
   * A month tap or a range picks the period (through onReplace); the chosen
   * months are highlighted instead of ticked, and there is no "Add" button.
   */
  pickOnly?: boolean;
}

/**
 * monthKey
 *
 * Builds a YYYY-MM string.
 *
 * @param {number} y - Year.
 * @param {number} m - Month, 1–12.
 * @returns {string} YYYY-MM.
 */
function monthKey(y: number, m: number): string {
  return `${y}-${String(m).padStart(2, "0")}`;
}

/**
 * monthIndex
 *
 * Counts months from year 0, so two months can be compared and subtracted.
 *
 * @param {string} key - YYYY-MM.
 * @returns {number} Month number.
 */
function monthIndex(key: string): number {
  const [y, m] = key.split("-").map(Number);
  return y * 12 + (m - 1);
}

/**
 * monthsBetween
 *
 * Lists every month from start to end, both included, oldest first.
 *
 * @param {string} start - First month, YYYY-MM.
 * @param {string} end - Last month, YYYY-MM.
 * @returns {string[]} YYYY-MM strings.
 */
export function monthsBetween(start: string, end: string): string[] {
  const out: string[] = [];
  for (let i = monthIndex(start); i <= monthIndex(end); i++)
    out.push(monthKey(Math.floor(i / 12), (i % 12) + 1));
  return out;
}

/**
 * lastMonths
 *
 * The last n months up to and including this month.
 *
 * @param {number} n - How many months.
 * @returns {string[]} YYYY-MM strings, oldest first.
 */
function lastMonths(n: number): string[] {
  const t = getTodayParts();
  const end = monthKey(t.y, t.m);
  const startIdx = monthIndex(end) - (n - 1);
  return monthsBetween(
    monthKey(Math.floor(startIdx / 12), (startIdx % 12) + 1),
    end,
  );
}

/**
 * MonthRangePicker
 *
 * The "Add month" picker on the Compare page, with two tabs:
 * - One month: tap a month to add it.
 * - Range: tap a first and a last month (across years with the arrows), then
 *   "Add" (adds them to the months shown) or "Show only these" (replaces them).
 *   Quick picks (last 3, 6 or 12 months, this year) replace the months shown.
 * Months already shown have a check mark and are not added twice. A range can
 * be at most `max` months long, and "Add" is off when the total would go over `max`.
 * With `pickOnly` (Home), a month or a range simply becomes the period shown.
 *
 * @param {MonthRangePickerProps} props
 */
const MonthRangePicker = ({
  chosen,
  max,
  onAdd,
  onReplace,
  pickOnly = false,
}: MonthRangePickerProps) => {
  const today = getTodayParts();
  const [tab, setTab] = useState<"one" | "range">(
    pickOnly && chosen.length > 1 ? "range" : "one",
  );
  const [year, setYear] = useState(() =>
    chosen.length ? Number(chosen[chosen.length - 1].slice(0, 4)) : today.y,
  );
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  const atMax = !pickOnly && chosen.length >= max;
  const range = start && end ? monthsBetween(start, end) : start ? [start] : [];
  const newCount = range.filter((m) => !chosen.includes(m)).length;
  const room = max - chosen.length;
  const canAdd = newCount > 0 && newCount <= room;

  // Range taps: first tap sets the start; a later month sets the end; an earlier
  // month (or a tap after a full range) starts again.
  const tapRange = (m: string) => {
    if (!start || end || monthIndex(m) < monthIndex(start)) {
      setStart(m);
      setEnd("");
    } else {
      setEnd(m);
    }
  };

  const quickPicks: { label: string; months: string[] }[] = [
    { label: "Last 3 months", months: lastMonths(3) },
    { label: "Last 6 months", months: lastMonths(6) },
    { label: "Last 12 months", months: lastMonths(12) },
    {
      label: "This year",
      months: monthsBetween(monthKey(today.y, 1), monthKey(today.y, today.m)),
    },
  ];

  return (
    <div className="flex w-full flex-col gap-3">
      <div
        role="tablist"
        aria-label="How to pick"
        className="flex gap-1 rounded-[14px] bg-panel p-1"
      >
        {(
          [
            ["one", "One month"],
            ["range", "Range"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`h-10 flex-1 rounded-[11px] text-[15px] font-bold transition-colors ${
              tab === id
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "range" && (
        <div className="flex flex-wrap gap-1.5">
          {quickPicks.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => onReplace(q.months)}
              className="h-9 rounded-full bg-panel px-3 text-[13px] font-semibold text-foreground hover:bg-border"
            >
              {q.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous year"
          onClick={() => setYear((y) => y - 1)}
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-panel text-foreground"
        >
          <ChevronLeft size={20} />
        </button>
        <span className="text-lg font-bold text-foreground">{year}</span>
        <button
          type="button"
          aria-label="Next year"
          onClick={() => setYear((y) => y + 1)}
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-panel text-foreground"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {MONTH_NAMES.map((name, idx) => {
          const m = monthKey(year, idx + 1);
          const isChosen = chosen.includes(m);
          const isCurrent = today.y === year && today.m === idx + 1;

          if (tab === "one" && pickOnly) {
            const on = chosen.length === 1 && isChosen;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={on}
                data-frost={on ? undefined : "month"}
                onClick={() => onReplace([m])}
                className={`h-11 rounded-[14px] text-[15px] font-semibold transition-colors ${
                  on
                    ? "bg-selected text-selected-foreground"
                    : `text-foreground hover:bg-panel ${isCurrent ? "border-[1.5px] border-foreground" : ""}`
                }`}
              >
                {name}
              </button>
            );
          }

          if (tab === "one") {
            return (
              <button
                key={m}
                type="button"
                disabled={isChosen || atMax}
                data-frost="month"
                onClick={() => onAdd([m])}
                className={`relative h-11 rounded-[14px] text-[15px] font-semibold text-foreground transition-colors hover:bg-panel disabled:hover:bg-transparent ${
                  isCurrent ? "border-[1.5px] border-foreground" : ""
                } ${isChosen ? "text-muted-foreground" : atMax ? "opacity-40" : ""}`}
              >
                {name}
                {isChosen && (
                  <Check
                    aria-hidden="true"
                    size={13}
                    strokeWidth={3}
                    className="absolute right-1.5 top-1.5 text-link"
                  />
                )}
              </button>
            );
          }

          // Range tab: months more than `max` after the start can't be the end.
          const i = monthIndex(m);
          const isEnd = start && i === monthIndex(end || start);
          const isStart = start && i === monthIndex(start);
          const inRange =
            start && end && i > monthIndex(start) && i < monthIndex(end);
          const tooFar = !!start && !end && i - monthIndex(start) >= max;
          return (
            <button
              key={m}
              type="button"
              disabled={tooFar}
              onClick={() => tapRange(m)}
              aria-pressed={!!(isStart || isEnd || inRange)}
              data-frost={isStart || isEnd || inRange ? undefined : "month"}
              data-gloss={isStart || isEnd ? "" : undefined}
              className={`relative h-11 rounded-[14px] text-[15px] font-semibold transition-colors disabled:opacity-30 ${
                isStart || isEnd
                  ? "bg-blue text-white"
                  : inRange
                    ? "bg-[color-mix(in_srgb,var(--blue)_16%,transparent)] text-foreground"
                    : `text-foreground hover:bg-panel ${isCurrent ? "border-[1.5px] border-foreground" : ""}`
              }`}
            >
              {name}
              {isChosen && !pickOnly && (
                <Check
                  aria-hidden="true"
                  size={13}
                  strokeWidth={3}
                  className={`absolute right-1.5 top-1.5 ${isStart || isEnd ? "text-white" : "text-link"}`}
                />
              )}
            </button>
          );
        })}
      </div>

      {tab === "one" && pickOnly ? null : tab === "one" ? (
        <p className="text-center text-[13px] text-muted-foreground">
          {atMax
            ? `Up to ${max} months. Remove one to add another.`
            : "Tap a month to add it. ✓ = already shown."}
        </p>
      ) : !start ? (
        <p className="text-center text-[13px] text-muted-foreground">
          Tap the first month, then the last month.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-center text-[14px] font-semibold text-foreground">
            {formatMonth(range[0], "short")}
            {range.length > 1
              ? ` – ${formatMonth(range[range.length - 1], "short")}`
              : ""}{" "}
            · {range.length} {range.length === 1 ? "month" : "months"}
          </p>
          {!end && (
            <p className="text-center text-[13px] text-muted-foreground">
              Now tap the last month.
            </p>
          )}
          {!pickOnly && newCount > room && (
            <p className="text-center text-[13px] font-semibold text-warn">
              Up to {max} months.{" "}
              {room > 0
                ? `Only ${room} more can be added.`
                : "No more can be added."}
            </p>
          )}
          <div className="flex gap-2">
            {pickOnly ? (
              <button
                type="button"
                onClick={() => onReplace(range)}
                className="h-11 flex-1 rounded-[14px] bg-blue text-[15px] font-bold text-white"
              >
                Show{" "}
                {range.length === 1
                  ? "this month"
                  : `these ${range.length} months`}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!canAdd}
                  onClick={() => onAdd(range)}
                  className="h-11 flex-1 rounded-[14px] bg-blue text-[15px] font-bold text-white disabled:opacity-40"
                >
                  {newCount > 0
                    ? `Add ${newCount} ${newCount === 1 ? "month" : "months"}`
                    : "Add"}
                </button>
                <button
                  type="button"
                  onClick={() => onReplace(range)}
                  className="h-11 flex-1 rounded-[14px] bg-selected text-[15px] font-bold text-selected-foreground"
                >
                  Show only these
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MonthRangePicker;
