import { useRef, useState, type PointerEvent } from "react";

import MaskedAmount from "@/components/MaskedAmount";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { CURRENCIES, formatMoney, type CurrencyTotals } from "@/utils/money";

/** Full currency names shown on the front card. */
const CURRENCY_NAMES: Record<string, string> = {
  $: "US Dollar",
  "៛": "Riel",
  Ks: "Kyat",
};

/** Where each card sits in the stack: front, just behind, at the back. */
const WEB_SLOTS = [
  { left: 0, top: 0, height: 232 },
  { left: 75, top: 11, height: 210 },
  { left: 150, top: 22, height: 188 },
];
const PHONE_SLOTS = [
  { left: 0, top: 0, height: 196 },
  { left: 24, top: 8, height: 180 },
  { left: 48, top: 16, height: 164 },
];

/** How far (px) a swipe must travel to change the card. */
const SWIPE_DISTANCE = 50;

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
      <div className={`flex justify-between gap-2 whitespace-nowrap ${compact ? "text-sm" : "text-[15px]"}`}>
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
 * The money card stack: one card per currency ($, ៛, Ks), the front card with the
 * other two stacked behind it to the right. Click (or tap) a card behind to bring
 * it forward; on phone, swipe left or right too. Cards slide to their new place.
 * Phone also shows page dots under the stack.
 *
 * @param {CurrencyCardsProps} props
 */
const CurrencyCards = ({ front, onFrontChange, spent, income, periodLabel }: CurrencyCardsProps) => {
  const isDesktop = useIsDesktop();
  const slots = isDesktop ? WEB_SLOTS : PHONE_SLOTS;
  const frontIndex = Math.max(0, CURRENCIES.indexOf(front as (typeof CURRENCIES)[number]));
  // The cards behind, in deck order: next one first. The old front card goes to the back.
  const behind = [1, 2].map((k) => CURRENCIES[(frontIndex + k) % CURRENCIES.length]);

  // Swipe (phone): the front card follows the finger, then the deck moves on release.
  const [dragX, setDragX] = useState(0);
  const drag = useRef<{ x: number; y: number; lock?: "h" | "v" } | null>(null);
  const onPointerDown = (e: PointerEvent) => {
    if (isDesktop) return;
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) d.lock = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
    if (d.lock === "h") setDragX(dx);
  };
  const onPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.lock === "h") {
      if (dragX <= -SWIPE_DISTANCE) onFrontChange(behind[0]);
      else if (dragX >= SWIPE_DISTANCE) onFrontChange(behind[1]);
    }
    setDragX(0);
  };
  const dragging = dragX !== 0;

  return (
    <>
      <div
        className="relative h-[196px] touch-pan-y select-none md:h-[232px] md:select-auto"
        style={{ maxWidth: isDesktop ? 590 : undefined }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {CURRENCIES.map((c) => {
          const slot = c === front ? 0 : behind.indexOf(c) + 1; // 0 = front, 1 = just behind, 2 = back
          const isFront = slot === 0;
          const follow = isFront && dragging;
          return (
            <div
              key={c}
              className={`group absolute w-[calc(100%-48px)] rounded-[28px] text-white ease-[cubic-bezier(0.22,1,0.36,1)] md:w-[min(440px,calc(100%-150px))] md:rounded-[30px] ${
                follow ? "transition-none" : "transition-[left,top,height,transform,box-shadow] duration-500"
              } ${isFront ? "shadow-money" : "md:hover:-translate-y-0.5"}`}
              style={{
                left: slots[slot].left,
                top: slots[slot].top,
                height: slots[slot].height,
                zIndex: 3 - slot,
                transform: follow ? `translateX(${dragX}px) rotate(${dragX / 40}deg)` : undefined,
              }}
            >
              {/* Backgrounds fade between front (bright) and behind (darker) colors,
                  over a solid base so the card is never see-through mid-fade. */}
              <div className={`absolute inset-0 rounded-[inherit] ${BEHIND_BG[1]}`} />
              <div className={`absolute inset-0 rounded-[inherit] bg-money transition-opacity duration-500 ${isFront ? "opacity-100" : "opacity-0"}`} />
              <div className={`absolute inset-0 rounded-[inherit] transition-opacity duration-500 ${BEHIND_BG[0]} ${slot === 1 ? "opacity-100" : "opacity-0"}`} />

              {/* Front content */}
              <div
                aria-hidden={!isFront}
                className={`absolute inset-0 flex flex-col justify-between px-6 py-[22px] transition-opacity duration-300 md:px-[30px] md:py-[26px] ${
                  isFront ? "opacity-100 delay-150" : "pointer-events-none opacity-0"
                }`}
              >
                <CardFace
                  currency={c}
                  spent={spent[c]}
                  income={income[c]}
                  periodLabel={periodLabel}
                  compact={!isDesktop}
                />
              </div>

              {/* Edge content when behind: tap to bring forward */}
              {!isFront && (
                <button
                  type="button"
                  onClick={() => onFrontChange(c)}
                  aria-label={`Show ${CURRENCY_NAMES[c]}`}
                  className="absolute inset-0 flex flex-col items-end justify-center gap-1 rounded-[inherit] pr-1.5 animate-in fade-in duration-300 md:px-[22px]"
                >
                  <span className="text-[15px] font-bold md:text-[22px]">{c}</span>
                  <MaskedAmount className="hidden text-[13px] opacity-85 md:block">{formatBare(spent[c], c)}</MaskedAmount>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Phone page dots */}
      <div className="relative mt-3 flex justify-center gap-1.5 md:hidden" role="tablist" aria-label="Currency cards">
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
    </>
  );
};

export default CurrencyCards;
