import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";

import { allCurrencies, currencyName, currencySymbol } from "@/utils/money";

/** Shown first in the list (most likely for this app's users), after the device's guess. */
const POPULAR = ["USD", "KHR", "MMK", "THB", "EUR", "SGD", "VND", "LAK", "MYR", "JPY", "CNY", "GBP"];

interface CurrencyPickerProps {
  /** Codes already chosen (shown ticked, cannot be picked again). */
  chosen: string[];
  /** Called with the picked code. */
  onPick: (code: string) => void;
  /** No more can be added: rows are disabled. */
  full?: boolean;
  /** A code to put at the very top (the device's guess). */
  suggested?: string;
}

/**
 * CurrencyPicker
 *
 * A searchable list of every currency (about 160): sign, name and code. Popular
 * ones come first, then all of them A–Z. Search by name or code ("baht", "THB").
 *
 * @param {CurrencyPickerProps} props
 */
const CurrencyPicker = ({ chosen, onPick, full, suggested }: CurrencyPickerProps) => {
  const [q, setQ] = useState("");
  const all = useMemo(() => allCurrencies(), []);
  const top = useMemo(
    () => [...new Set([...(suggested ? [suggested] : []), ...POPULAR])].filter((c) => all.includes(c) || POPULAR.includes(c)),
    [all, suggested]
  );

  const term = q.trim().toLowerCase();
  const matches = term
    ? all.filter((c) => c.toLowerCase().includes(term) || currencyName(c).toLowerCase().includes(term))
    : null;

  const row = (c: string) => {
    const isChosen = chosen.includes(c);
    return (
      <li key={c}>
        <button
          type="button"
          disabled={isChosen || full}
          onClick={() => onPick(c)}
          className="flex h-14 w-full items-center gap-3 rounded-2xl px-3 text-left transition-colors enabled:hover:bg-panel disabled:cursor-default"
        >
          <span className="flex h-10 w-12 flex-none items-center justify-center rounded-xl bg-panel text-[15px] font-bold">
            {currencySymbol(c)}
          </span>
          <span className={`flex min-w-0 flex-1 flex-col ${!isChosen && full ? "opacity-45" : ""}`}>
            <span className="truncate text-base font-semibold">{currencyName(c)}</span>
            <span className="text-[13px] text-muted-foreground">{c}</span>
          </span>
          {isChosen && <Check size={20} className="flex-none text-blue" aria-label="Chosen" />}
        </button>
      </li>
    );
  };

  return (
    <div className="flex min-h-0 flex-col gap-2">
      <label className="flex h-12 flex-none items-center gap-2.5 rounded-2xl bg-panel px-4 text-muted-foreground">
        <Search size={18} />
        <input
          aria-label="Search currencies"
          placeholder="Search: baht, euro, THB…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {matches ? (
          matches.length > 0 ? (
            <ul aria-label="Currencies">{matches.map(row)}</ul>
          ) : (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">No currency matches "{q.trim()}".</p>
          )
        ) : (
          <>
            <p className="px-3 pb-1 pt-2 text-[13px] font-bold text-muted-foreground">Popular</p>
            <ul aria-label="Popular currencies">{top.map(row)}</ul>
            <p className="px-3 pb-1 pt-3 text-[13px] font-bold text-muted-foreground">All currencies</p>
            <ul aria-label="All currencies">{all.filter((c) => !top.includes(c)).map(row)}</ul>
          </>
        )}
      </div>
    </div>
  );
};

export default CurrencyPicker;
