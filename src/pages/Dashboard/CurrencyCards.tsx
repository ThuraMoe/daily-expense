import { useEffect, useRef } from "react";

import MaskedAmount from "@/components/MaskedAmount";
import { CURRENCIES, formatMoney, type CurrencyTotals } from "@/utils/money";

/** Full currency names shown on the front card. */
const CURRENCY_NAMES: Record<string, string> = {
  $: "US Dollar",
  "៛": "Riel",
  Ks: "Kyat",
};

/** Background of each card when it is behind the front one (by stack position). */
const BEHIND_BG = ["bg-money-behind-1", "bg-money-behind-2"];

interface CurrencyCardsProps {
  /** Currency on the front card. */
  front: string;
  /** Called when the user brings another currency forward. */
  onFrontChange: (currency: string) => void;
  /** Spent per currency in the period. */
  spent: CurrencyTotals;
  /** Income per currency in the period. */
  income: CurrencyTotals;
  /** Period shown on the card, e.g. "Dec 1 – 21". */
  periodLabel: string;
}

/**
 * formatBare
 *
 * Formats an amount without its symbol (for the narrow edge of a back card).
 *
 * @param {number} amount - The amount.
 * @param {string} currency - Its currency.
 * @returns {string} e.g. "86,000".
 */
function formatBare(amount: number, currency: string): string {
  return formatMoney(amount, currency).replace(currency, "").trim();
}

/**
 * CardFace
 *
 * Content of the front money card: currency name, period, spent amount, income and money left.
 */
const CardFace = ({
  currency,
  spent,
  income,
  periodLabel,
  compact,
}: {
  currency: string;
  spent: number;
  income: number;
  periodLabel: string;
  compact?: boolean;
}) => {
  const left = income - spent;
  return (
    <>
      <div className="flex justify-between text-[15px] font-semibold">
        <span>{CURRENCY_NAMES[currency]}</span>
        <span>{periodLabel}</span>
      </div>
      <MaskedAmount
        className={`text-center font-bold tracking-[-1px] ${compact ? "text-[42px]" : "text-[46px]"}`}
      >
        {formatMoney(spent, currency)}
      </MaskedAmount>
      <div className="flex justify-between gap-2 text-[15px]">
        <span>
          Income <MaskedAmount>{formatMoney(income, currency)}</MaskedAmount>
        </span>
        {income > 0 && (
          <MaskedAmount className="font-bold">
            {left >= 0
              ? `${formatMoney(left, currency)} left`
              : `${formatMoney(-left, currency)} over`}
          </MaskedAmount>
        )}
      </div>
    </>
  );
};

/**
 * CurrencyCards
 *
 * The blue money card stack: one card per currency ($, ៛, Ks). Web: the front card
 * with the other two stacked behind it to the right (click one to bring it
 * forward). Phone: a swipeable row of cards with page dots.
 *
 * @param {CurrencyCardsProps} props
 */
const CurrencyCards = ({ front, onFrontChange, spent, income, periodLabel }: CurrencyCardsProps) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const behind = CURRENCIES.filter((c) => c !== front);
  const frontIndex = CURRENCIES.indexOf(front as (typeof CURRENCIES)[number]);

  // Keep the phone carousel in step when the front card changes elsewhere.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.children[frontIndex] as HTMLElement | undefined;
    if (card && Math.abs(el.scrollLeft - card.offsetLeft) > 4) {
      el.scrollTo({ left: card.offsetLeft, behavior: "smooth" });
    }
  }, [frontIndex]);

  // Phone: once scrolling stops, the card closest to the left edge becomes the front card.
  const scrollTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(scrollTimer.current), []);
  const onScroll = () => {
    window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => {
      const el = scrollerRef.current;
      if (!el) return;
      const cards = Array.from(el.children) as HTMLElement[];
      let best = 0;
      cards.forEach((c, i) => {
        if (Math.abs(c.offsetLeft - el.scrollLeft) < Math.abs(cards[best].offsetLeft - el.scrollLeft)) best = i;
      });
      if (CURRENCIES[best] !== front) onFrontChange(CURRENCIES[best]);
    }, 140);
  };

  return (
    <>
      {/* Web stack */}
      <div className="relative hidden h-[232px] md:block" style={{ maxWidth: 590 }}>
        {[...behind].reverse().map((c) => {
          const pos = behind.indexOf(c); // 0 = just behind the front card
          return (
            <button
              key={c}
              type="button"
              onClick={() => onFrontChange(c)}
              aria-label={`Show ${CURRENCY_NAMES[c]}`}
              className={`absolute flex w-[min(440px,calc(100%-150px))] flex-col items-end justify-center gap-1 rounded-[30px] px-[22px] text-white transition-transform hover:-translate-y-0.5 ${BEHIND_BG[pos]}`}
              style={{
                left: pos === 0 ? 75 : 150,
                top: pos === 0 ? 11 : 22,
                height: pos === 0 ? 210 : 188,
              }}
            >
              <span className="text-[22px] font-bold">{c}</span>
              <MaskedAmount className="text-[13px] opacity-85">{formatBare(spent[c], c)}</MaskedAmount>
            </button>
          );
        })}
        <div className="absolute left-0 top-0 flex h-[232px] w-[min(440px,calc(100%-150px))] flex-col justify-between rounded-[30px] bg-money px-[30px] py-[26px] text-white shadow-money">
          <CardFace currency={front} spent={spent[front]} income={income[front]} periodLabel={periodLabel} />
        </div>
      </div>

      {/* Phone carousel */}
      <div className="md:hidden">
        <div
          ref={scrollerRef}
          onScroll={onScroll}
          className="scrollbar-none -mx-4 -mb-14 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-14 sm:-mx-[18px] sm:scroll-px-[18px] sm:px-[18px]"
        >
          {CURRENCIES.map((c, i) => (
            <div
              key={c}
              className={`flex h-[196px] w-[calc(100%-56px)] max-w-[340px] flex-none snap-start flex-col justify-between rounded-[28px] px-6 py-[22px] text-white ${
                i === 0 ? "bg-money shadow-money" : BEHIND_BG[i - 1]
              }`}
            >
              <CardFace currency={c} spent={spent[c]} income={income[c]} periodLabel={periodLabel} compact />
            </div>
          ))}
        </div>
        <div className="relative mt-3 flex justify-center gap-1.5" role="tablist" aria-label="Currency cards">
          {CURRENCIES.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={c === front}
              aria-label={CURRENCY_NAMES[c]}
              onClick={() => onFrontChange(c)}
              className="flex h-6 items-center px-0.5"
            >
              <span
                className={`block h-1.5 rounded-full transition-all ${
                  c === front ? "w-[22px] bg-blue" : "w-1.5 bg-[#c9cad6] dark:bg-[#3a3a4a]"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </>
  );
};

export default CurrencyCards;
