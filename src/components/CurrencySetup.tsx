import { useState } from "react";
import { X } from "lucide-react";

import CurrencyPicker from "@/components/CurrencyPicker";
import { suggestCurrency, useCurrencies } from "@/context/CurrencyContext";
import { MAX_CURRENCIES, currencyName, currencySymbol } from "@/utils/money";

/**
 * CurrencySetup
 *
 * Shown once to a new user, before anything else: "Which currencies do you use?"
 * The device's likely currency is already picked; the user can change it and add
 * up to 3. "Continue" saves the choice (it can be changed later on Me → Currencies).
 */
const CurrencySetup = () => {
  const { needsSetup, setCurrencies } = useCurrencies();
  const [picked, setPicked] = useState<string[]>(() => [suggestCurrency()]);

  if (!needsSetup) return null;
  const full = picked.length >= MAX_CURRENCIES;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="currency-setup-title"
      className="fixed inset-0 z-[90] flex items-stretch justify-center bg-page md:items-center md:p-6"
    >
      <div className="flex h-full w-full max-w-[480px] flex-col gap-4 bg-card px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))] md:h-[min(760px,92dvh)] md:rounded-[32px] md:p-8 md:shadow-panel">
        <div className="flex flex-col gap-1.5">
          <h1 id="currency-setup-title" className="text-[28px] font-bold leading-tight">
            Which currencies do you use?
          </h1>
          <p className="text-base text-muted-foreground">
            Pick up to {MAX_CURRENCIES}. Most people use one. You can change this later on Me → Currencies.
          </p>
        </div>

        <ul className="flex flex-wrap gap-2" aria-label="Your currencies">
          {picked.map((c) => (
            <li key={c} className="flex h-11 items-center gap-2 rounded-full bg-selected pl-4 pr-1.5 text-[15px] font-bold text-selected-foreground">
              <span>
                {currencySymbol(c)} · {currencyName(c)}
              </span>
              <button
                type="button"
                aria-label={`Remove ${currencyName(c)}`}
                disabled={picked.length === 1}
                onClick={() => setPicked(picked.filter((x) => x !== c))}
                className="flex h-8 w-8 items-center justify-center rounded-full disabled:opacity-30"
              >
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
        {full && <p className="-mt-2 text-[13px] font-semibold text-muted-foreground">Up to {MAX_CURRENCIES}. Remove one to add another.</p>}

        <div className="flex min-h-0 flex-1 flex-col">
          <CurrencyPicker chosen={picked} full={full} suggested={picked[0]} onPick={(c) => setPicked([...picked, c])} />
        </div>

        <button
          type="button"
          onClick={() => setCurrencies(picked)}
          className="h-[56px] flex-none rounded-[20px] bg-blue text-lg font-bold text-white"
        >
          Continue
        </button>
      </div>
    </div>
  );
};

export default CurrencySetup;
