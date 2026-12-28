import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";

import CurrencyPicker from "@/components/CurrencyPicker";
import { useCurrencies } from "@/context/CurrencyContext";
import { MAX_CURRENCIES, currencyName, currencySymbol } from "@/utils/money";
import { FreeFlakes, PanelScene, SnowCap } from "@/components/theme/Christmas";

interface CurrenciesSheetProps {
  open: boolean;
  onClose: () => void;
}

/**
 * CurrenciesSheet
 *
 * The "Currencies" window on Me: the user's currencies (1 to 3) in order, the first
 * one shown first on Home. Move one up or down, remove one (not the last), or
 * "+ Add currency" from the full list. Every change saves at once. Removing a
 * currency deletes nothing: its expenses still show wherever they have money.
 * Bottom sheet on phone, centred window on PC.
 *
 * @param {CurrenciesSheetProps} props
 */
const CurrenciesSheet = ({ open, onClose }: CurrenciesSheetProps) => {
  const { currencies, setCurrencies } = useCurrencies();
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (open) setAdding(false);
  }, [open]);

  // Escape closes the list first, then the window.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (adding) setAdding(false);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, adding, onClose]);

  if (!open) return null;
  const full = currencies.length >= MAX_CURRENCIES;

  const move = (i: number, dir: -1 | 1) => {
    const next = [...currencies];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setCurrencies(next);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center">
      <button type="button" data-dim aria-label="Close" className="absolute inset-0 bg-[#0b0b12]/45" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Currencies"
        data-xm-sheet
        className="relative flex max-h-[90dvh] w-full flex-col gap-4 rounded-t-[30px] bg-card p-6 pb-[max(24px,env(safe-area-inset-bottom))] md:max-h-[80dvh] md:w-[460px] md:rounded-[30px]"
      >
        <PanelScene />
        <FreeFlakes count={16} seed={5} />
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold text-title">Currencies</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            data-xm-solid
            data-frost
                className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <ul className="flex flex-col gap-2" aria-label="Your currencies">
          {currencies.map((c, i) => (
            <li key={c} className="xm-host flex items-center gap-2 rounded-[18px] bg-panel py-2 pl-3 pr-2">
              {i === 0 && <SnowCap seed={17} />}
              <span className="flex h-10 w-12 flex-none items-center justify-center rounded-xl bg-card text-[15px] font-bold">
                {currencySymbol(c)}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-base font-semibold">{currencyName(c)}</span>
                <span className="text-[13px] text-muted-foreground">{i === 0 ? `${c} · shown first` : c}</span>
              </span>
              <button
                type="button"
                aria-label={`Move ${currencyName(c)} up`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
                className="flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-25"
              >
                <ArrowUp size={18} />
              </button>
              <button
                type="button"
                aria-label={`Move ${currencyName(c)} down`}
                disabled={i === currencies.length - 1}
                onClick={() => move(i, 1)}
                className="flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-25"
              >
                <ArrowDown size={18} />
              </button>
              <button
                type="button"
                aria-label={`Remove ${currencyName(c)}`}
                disabled={currencies.length === 1}
                onClick={() => setCurrencies(currencies.filter((x) => x !== c))}
                className="flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-25"
              >
                <X size={18} />
              </button>
            </li>
          ))}
        </ul>

        {adding ? (
          <div className="flex min-h-[280px] flex-1 flex-col">
            <CurrencyPicker
              chosen={currencies}
              full={full}
              onPick={(c) => {
                setCurrencies([...currencies, c]);
                setAdding(false);
              }}
            />
          </div>
        ) : full ? (
          <p className="text-[13px] font-semibold text-muted-foreground">
            Up to {MAX_CURRENCIES} at a time. Remove one to add another.
          </p>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex h-[52px] items-center justify-center gap-2 rounded-[18px] border-[1.5px] border-dashed border-foreground/40 text-base font-bold"
          >
            <Plus size={18} /> Add currency
          </button>
        )}

        <p className="text-[13px] text-muted-foreground">
          Removing a currency deletes nothing: its expenses still show wherever they have money. Currencies are never
          added together.
        </p>
      </div>
    </div>
  );
};

export default CurrenciesSheet;
