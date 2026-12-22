import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays } from "lucide-react";

import MonthPicker from "@/components/DateFilter/MonthPicker";
import { formatMonth } from "@/utils/period";

interface MonthButtonProps {
  /** Selected month, YYYY-MM. */
  value: string;
  /** Called with the new month. */
  onChange: (month: string) => void;
  /** "outline" = 1.5px ink border (top bars); "soft" = grey fill (inside a card). */
  variant?: "outline" | "soft";
  /** Extra classes for the button (height, radius). */
  className?: string;
}

/**
 * MonthButton
 *
 * A button showing the month ("December 2026") that opens a month grid to pick another.
 *
 * @param {MonthButtonProps} props
 */
const MonthButton = ({ value, onChange, variant = "outline", className = "" }: MonthButtonProps) => {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Month: ${formatMonth(value)}. Change month`}
          className={`flex items-center gap-2 whitespace-nowrap px-3.5 text-base font-bold ${
            variant === "outline" ? "border-[1.5px] border-foreground" : "bg-panel"
          } ${className}`}
        >
          <CalendarDays size={18} strokeWidth={1.8} />
          {/* Short label ("Dec 2026") on very small phones so the top bar fits. */}
          <span className="min-[380px]:hidden">{formatMonth(value, "short")}</span>
          <span className="hidden min-[380px]:inline">{formatMonth(value)}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          className="z-50 w-[300px] rounded-[26px] bg-card p-4 text-foreground shadow-panel"
        >
          <MonthPicker
            selected={value}
            onSelect={(m) => {
              onChange(m);
              setOpen(false);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

export default MonthButton;
