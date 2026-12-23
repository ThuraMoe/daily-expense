import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays } from "lucide-react";

import MonthRangePicker, { monthsBetween } from "@/components/MonthRangePicker";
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
}

/** Longest range the Home page shows (same limit as Compare). */
const MAX_MONTHS = 12;

/**
 * PeriodButton
 *
 * The Home page's month button ("December 2026", or "Jul – Dec 2026" for a
 * range). It opens a picker with two tabs: One month (tap a month) and Range
 * (tap a first and a last month, or a quick pick such as "Last 6 months").
 *
 * @param {PeriodButtonProps} props
 */
const PeriodButton = ({ value, onChange, className = "" }: PeriodButtonProps) => {
  const [open, setOpen] = useState(false);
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
          className={`flex items-center gap-2 whitespace-nowrap border-[1.5px] border-foreground px-3.5 text-base font-bold ${className}`}
        >
          <CalendarDays size={18} strokeWidth={1.8} />
          {single ? (
            <>
              {/* Short label ("Dec 2026") on very small phones so the top bar fits. */}
              <span className="min-[380px]:hidden">{formatMonth(value.from, "short")}</span>
              <span className="hidden min-[380px]:inline">{formatMonth(value.from)}</span>
            </>
          ) : (
            <span>{formatMonthRange(value.from, value.to)}</span>
          )}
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
