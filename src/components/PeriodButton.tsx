import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

import MonthRangePicker, { monthsBetween } from "@/components/MonthRangePicker";
import { useSwipe } from "@/hooks/useSwipe";
import { formatMonth, formatMonthRange } from "@/utils/period";

/** A run of months, both ends included (from === to for one month). */
export interface MonthPeriod {
  /** First month, YYYY-MM. */
  from: string;
  /** Last month, YYYY-MM. */
  to: string;
}

interface PeriodButtonProps {
  /** The period shown. */
  value: MonthPeriod;
  /** Called with the new period. */
  onChange: (period: MonthPeriod) => void;
  /** Extra classes for the button (height, radius, display). */
  className?: string;
  /** Phone: called with 1 (next) or -1 (previous) when the button is swiped left or right. */
  onShift?: (dir: 1 | -1) => void;
}

/**
 * compactRange
 *
 * Range label that fits the phone top bar: "Jul – Dec ’26" in one year,
 * "Nov ’25 – Feb ’26" across years. `tight` drops the spaces for small phones;
 * below 360px the years are dropped too ("Nov–Feb"; the page heading has them).
 *
 * @param {string} from - First month, YYYY-MM.
 * @param {string} to - Last month, YYYY-MM.
 * @param {boolean} tight - No spaces around the dash.
 * @returns {string} The label.
 */
function compactRange(from: string, to: string, tight = false): string {
  const name = (m: string) => formatMonth(m, "short").split(" ")[0];
  const yy = (m: string) => `’${m.slice(2, 4)}`;
  const dash = tight ? "–" : " – ";
  return from.slice(0, 4) === to.slice(0, 4)
    ? `${name(from)}${dash}${name(to)} ${yy(to)}`
    : `${name(from)} ${yy(from)}${dash}${name(to)} ${yy(to)}`;
}

/** Longest range the Home page shows (same limit as Compare). */
const MAX_MONTHS = 12;

/**
 * PeriodButton
 *
 * The Home page's month button ("December 2026", or "Jul – Dec 2026" for a
 * range). It opens a picker with two tabs: One month (tap a month) and Range
 * (tap a first and a last month, or a quick pick such as "Last 6 months").
 * With `onShift`, a swipe on phone moves to the next (left) or previous (right)
 * period; faint ‹ › marks at the edges hint at it.
 *
 * @param {PeriodButtonProps} props
 */
const PeriodButton = ({
  value,
  onChange,
  className = "",
  onShift,
}: PeriodButtonProps) => {
  const [open, setOpen] = useState(false);
  const swipe = useSwipe((dir) => onShift?.(dir));
  const single = value.from === value.to;
  const pick = (months: string[]) => {
    if (!months.length) return;
    onChange({ from: months[0], to: months[months.length - 1] });
    setOpen(false);
  };
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Period: ${single ? formatMonth(value.from) : formatMonthRange(value.from, value.to)}. Change period`}
          {...(onShift ? swipe.bind : {})}
          data-period-button
          className={`relative flex touch-pan-y select-none items-center gap-2 overflow-hidden whitespace-nowrap border-[1.5px] border-foreground text-base font-bold ${onShift ? "px-[18px] min-[380px]:px-[22px] md:px-3.5" : "px-3.5"} ${className}`}
        >
          {onShift && (
            <>
              <ChevronLeft
                aria-hidden="true"
                size={13}
                strokeWidth={2.4}
                className="absolute left-1 opacity-30 min-[380px]:left-1.5 md:hidden"
              />
              <ChevronRight
                aria-hidden="true"
                size={13}
                strokeWidth={2.4}
                className="absolute right-1 opacity-30 min-[380px]:right-1.5 md:hidden"
              />
            </>
          )}
          <span
            className="flex items-center gap-2"
            style={onShift ? swipe.contentStyle : undefined}
          >
            <CalendarDays size={18} strokeWidth={1.8} className={onShift ? "hidden flex-none md:block" : "flex-none"} />
            {single ? (
              <>
                {/* Short label ("Dec 2026") on very small phones so the top bar fits. */}
                <span className="min-[380px]:hidden">
                  {formatMonth(value.from, "short")}
                </span>
                <span className="hidden min-[380px]:inline">
                  {formatMonth(value.from)}
                </span>
              </>
            ) : (
              <>
              {/* Phone: shorter labels so a range never pushes the top bar wider than the screen. */}
              <span className="min-[360px]:hidden">{compactRange(value.from, value.to, true).replace(/ ’\d\d/g, "")}</span>
              <span className="hidden text-[14px] min-[360px]:inline min-[380px]:hidden">
                {compactRange(value.from, value.to, true)}
              </span>
              <span className="hidden min-[380px]:inline md:hidden">{compactRange(value.from, value.to)}</span>
              <span className="hidden md:inline">{formatMonthRange(value.from, value.to)}</span>
            </>
            )}
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-[min(340px,calc(100vw-24px))] rounded-[26px] bg-card p-4 text-foreground shadow-panel"
        >
          <MonthRangePicker
            pickOnly
            chosen={monthsBetween(value.from, value.to)}
            max={MAX_MONTHS}
            onAdd={pick}
            onReplace={pick}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

export default PeriodButton;
