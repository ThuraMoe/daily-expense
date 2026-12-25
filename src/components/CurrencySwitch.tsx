import { useCurrencies } from "@/context/CurrencyContext";
import { currencyCode, currencyName, currencySymbol } from "@/utils/money";

interface CurrencySwitchProps {
  /** Selected currency code. */
  value: string;
  /** Called with the new currency code. */
  onChange: (code: string) => void;
}

/**
 * CurrencySwitch
 *
 * The segmented currency switch in the add panels ($ / ៛ / Ks …), showing the
 * user's currencies; the selected one is in inverse colors. When editing a record
 * in a currency the user has since removed, that currency is added at the end so
 * the record keeps it. With only one currency there is nothing to choose: just its
 * sign is shown (no button, no Tab stop).
 *
 * @param {CurrencySwitchProps} props
 */
const CurrencySwitch = ({ value, onChange }: CurrencySwitchProps) => {
  const { currencies } = useCurrencies();
  const selected = currencyCode(value);
  const options = currencies.includes(selected) ? currencies : [...currencies, selected];

  if (options.length === 1)
    return (
      <span
        aria-label={`Currency: ${currencyName(selected)}`}
        className="flex h-[44px] min-w-[44px] flex-none items-center justify-center rounded-[13px] bg-panel px-2 text-[15px] font-bold"
      >
        {currencySymbol(selected)}
      </span>
    );

  return (
    <div role="radiogroup" aria-label="Currency" className="flex flex-none gap-0.5 rounded-[13px] bg-panel p-[3px]">
      {options.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={selected === c}
          aria-label={currencyName(c)}
          onClick={() => onChange(c)}
          className={`h-[38px] min-w-10 rounded-[10px] px-1.5 text-[15px] font-bold transition-colors ${
            selected === c ? "bg-selected text-selected-foreground" : "text-foreground"
          }`}
        >
          {currencySymbol(c)}
        </button>
      ))}
    </div>
  );
};

export default CurrencySwitch;
