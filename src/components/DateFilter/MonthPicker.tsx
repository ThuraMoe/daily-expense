import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTodayParts, MONTH_NAMES } from "./types";

export interface MonthPickerProps {
  selected: string; // YYYY-MM
  onSelect: (month: string) => void;
}

/**
 * MonthPicker
 *
 * Displays a 3×4 grid of month abbreviations for a given year.
 * Arrows navigate between years. The current month is ringed; the
 * selected month is filled with the primary colour.
 *
 * @param {MonthPickerProps} props
 */
const MonthPicker = ({ selected, onSelect }: MonthPickerProps) => {
  const today = getTodayParts();
  const initYear = selected ? Number(selected.split("-")[0]) : today.y;
  const [year, setYear] = useState(initYear);

  const selYear = selected ? Number(selected.split("-")[0]) : null;
  const selMonth = selected ? Number(selected.split("-")[1]) : null;

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between">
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
          const m = idx + 1;
          const isSel = selYear === year && selMonth === m;
          const isCurrent = today.y === year && today.m === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => onSelect(`${year}-${String(m).padStart(2, "0")}`)}
              className={[
                "h-11 rounded-[14px] text-[15px] font-semibold transition-colors",
                isSel
                  ? "bg-blue text-white"
                  : isCurrent
                  ? "border-[1.5px] border-foreground text-foreground hover:bg-panel"
                  : "text-foreground hover:bg-panel",
              ].join(" ")}
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MonthPicker;
