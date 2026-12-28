import { useRef, useState, type PointerEvent } from "react";

import LimitRing from "@/components/LimitRing";
import MaskedAmount from "@/components/MaskedAmount";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { GoldBorder, SnowCap } from "@/components/theme/Christmas";
import { FirSprays } from "@/components/theme/Forest";
import { NyGift, NyGreeting } from "@/components/theme/NewYear";
import { useNewYear } from "@/context/AppearanceContext";
import { currencyName, currencySymbol, formatMoney, type CurrencyTotals } from "@/utils/money";

/**
 * Where each card sits in the stack: front, just behind, at the back (heights without a
 * limit ring). Cards beyond the third (a removed currency that still has money) wait
 * hidden at the back.
 */
const WEB_SLOTS = [
  { left: 0, top: 0, height: 252 },
  { left: 75, top: 11, height: 230 },
  { left: 150, top: 22, height: 208 },
];
const PHONE_SLOTS = [
  { left: 0, top: 0, height: 224 },
  { left: 24, top: 8, height: 208 },
  { left: 48, top: 16, height: 192 },
];
/**
 * Extra height for every card while the front card shows a monthly limit: the ring
 * block (limit line and "left" / "over" pill under the amount) is taller than the
 * plain Spent block.
 */
const LIMIT_EXTRA = { web: 30, phone: 34 };
/**
 * New Year on phone: the money cards are this much taller, so the greeting fits between
 * the top row and the amount (the one layout change of that theme, from its guide).
 */
const NEWYEAR_PHONE_EXTRA = 54;

/** How far (px) a swipe must travel to change the card. */
const SWIPE_DISTANCE = 50;

/** Background of each card when it is behind the front one (by stack position). */
const BEHIND_BG = ["bg-money-behind-1", "bg-money-behind-2"];

interface CurrencyCardsProps {
  /** The cards, in deck order (the user's currencies, plus any other with money in the period). */
  currencies: string[];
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
  /** Monthly limit per currency (only those with one, while "Show on Home" is on). */
  monthLimits?: Partial<Record<string, number>>;
  /** Opens the spending limits window (tap on the limit ring). */
  onLimitClick?: () => void;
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
  return formatMoney(amount, currency).replace(currencySymbol(currency), "").trim();
}

/**
 * fitSize
 *
 * Font size for the Spent amount beside the limit ring: as big as `max` px, but
 * small enough that the whole amount fits the width of its column (a container),
 * so a long amount such as "Ks 1,250,000" never runs under the ring.
 *
 * @param {string} text - The formatted amount.
 * @param {number} max - Largest font size in px.
 * @returns {string} A CSS font-size value.
 */
function fitSize(text: string, max: number): string {
  // A bold digit is about 0.6em wide; the -1.2px tracking gives a little back.
  return `min(${max}px, ${(100 / (text.length * 0.6)).toFixed(2)}cqw)`;
}

/**
 * CardFace
 *
 * Content of the front money card: currency name and period, "Spent" with the big
 * amount (with the monthly limit ring on the right, its limit and a "left" / "over"
 * pill under the amount, when there is a limit), and two boxes: Income, and
 * Left (white, so it stands out) or Over (red text) when spending is above income.
 */
const CardFace = ({
  currency,
  spent,
  income,
  periodLabel,
  compact,
  monthLimit,
  onLimitClick,
  greetingSpace,
}: {
  greetingSpace?: boolean;
  currency: string;
  spent: number;
  income: number;
  periodLabel: string;
  compact?: boolean;
  monthLimit?: number;
  onLimitClick?: () => void;
}) => {
  const left = income - spent;
  return (
    <>
      <div className="flex justify-between gap-3 text-[15px] font-semibold">
        <span className="truncate">{currencyName(currency)}</span>
        <span className="flex-none">{periodLabel}</span>
      </div>
      {/* New Year (phone): room for the greeting under the top row. */}
      {greetingSpace && <div aria-hidden="true" className="h-[46px] flex-none" />}
      {monthLimit ? (
        <div className="flex items-center gap-3">
          <div className="@container flex min-w-0 flex-1 flex-col">
            <span className="text-[13px] font-semibold opacity-75">Spent</span>
            <span
              className="block truncate font-bold leading-[1.05] tracking-[-1.2px]"
              style={{ fontSize: fitSize(formatMoney(spent, currency), compact ? 40 : 48) }}
            >
              <MaskedAmount>{formatMoney(spent, currency)}</MaskedAmount>
            </span>
            <span className="mt-1 truncate text-xs font-semibold opacity-90">
              {/* A long limit (Ks, ៛) on a phone drops "Monthly" so the amount still fits. */}
              {compact && formatMoney(monthLimit, currency).length > 9 ? "Limit" : "Monthly limit"}{" "}
              <MaskedAmount>{formatMoney(monthLimit, currency)}</MaskedAmount>
            </span>
            <span
              className={`mt-1.5 max-w-full self-start truncate rounded-full px-2.5 py-0.5 text-xs font-bold ${
                spent > monthLimit + 0.004 ? "bg-over-pill text-over-pill-foreground" : "bg-white/20 text-white"
              }`}
            >
              {spent > monthLimit + 0.004 ? (
                <>
                  ↑ <MaskedAmount>{formatMoney(spent - monthLimit, currency)}</MaskedAmount> over
                </>
              ) : (
                <>
                  <MaskedAmount>{formatMoney(monthLimit - spent, currency)}</MaskedAmount> left
                </>
              )}
            </span>
          </div>
          <LimitRing
            spent={spent}
            limit={monthLimit}
            onClick={onLimitClick}
            className={compact ? "size-20 min-[380px]:size-[92px]" : "size-[104px]"}
          />
        </div>
      ) : (
        <div className="flex min-w-0 flex-col">
          <span className="text-[13px] font-semibold opacity-75">Spent</span>
          <MaskedAmount
            className={`truncate font-bold leading-[1.05] tracking-[-1.2px] ${compact ? "text-[40px]" : "text-[48px]"}`}
          >
            {formatMoney(spent, currency)}
          </MaskedAmount>
        </div>
      )}
      <div className="flex gap-2">
        <div className="flex min-w-0 flex-1 flex-col rounded-2xl bg-white/15 px-3 py-1.5">
          <span className="text-xs font-semibold opacity-80">Income</span>
          <MaskedAmount className={`truncate font-bold ${compact ? "text-base" : "text-[17px]"}`}>
            {formatMoney(income, currency)}
          </MaskedAmount>
        </div>
        {income > 0 && (
          <div
            className={`flex min-w-0 flex-1 flex-col rounded-2xl bg-white px-3 py-1.5 ${left >= 0 ? "text-money-left" : "text-[#b0003a]"}`}
          >
            <span className="text-xs font-semibold opacity-80">{left >= 0 ? "Left" : "Over"}</span>
            <MaskedAmount className={`truncate font-bold ${compact ? "text-base" : "text-[17px]"}`}>
              {formatMoney(Math.abs(left), currency)}
            </MaskedAmount>
          </div>
        )}
      </div>
    </>
  );
};

/**
 * CurrencyCards
 *
 * The money card stack: one card per currency (the user's, up to 3), the front card
 * with the others stacked behind it to the right. Click (or tap) a card behind to
 * bring it forward; on phone, swipe left or right too. Cards slide to their new place.
 * Phone also shows page dots under the stack. With one currency there is one card,
 * full width, and no dots or swipe. A currency with a monthly limit shows
 * a limit ring on its card; tapping it opens the limits window.
 *
 * @param {CurrencyCardsProps} props
 */
const CurrencyCards = ({
  currencies,
  front,
  onFrontChange,
  spent,
  income,
  periodLabel,
  monthLimits,
  onLimitClick,
}: CurrencyCardsProps) => {
  const isDesktop = useIsDesktop();
  const n = currencies.length;
  // The whole stack grows while the front card shows a limit ring.
  const newYear = useNewYear();
  const extra =
    (monthLimits?.[front] ? LIMIT_EXTRA[isDesktop ? "web" : "phone"] : 0) + (newYear && !isDesktop ? NEWYEAR_PHONE_EXTRA : 0);
  const slots = (isDesktop ? WEB_SLOTS : PHONE_SLOTS).map((sl) => ({ ...sl, height: sl.height + extra }));
  const frontIndex = Math.max(0, currencies.indexOf(front));
  // The cards behind, in deck order: next one first. The old front card goes to the back.
  const behind = Array.from({ length: n - 1 }, (_, k) => currencies[(frontIndex + k + 1) % n]);
  // Each card leaves room on the right for the edges of the cards behind it.
  const shown = Math.min(n, 3) - 1;
  const width = isDesktop ? `min(440px, calc(100% - ${shown * 75}px))` : `calc(100% - ${shown * 24}px)`;

  // Swipe (phone): the front card follows the finger, then the deck moves on release.
  const [dragX, setDragX] = useState(0);
  const drag = useRef<{ x: number; y: number; lock?: "h" | "v" } | null>(null);
  const onPointerDown = (e: PointerEvent) => {
    if (isDesktop || n < 2) return;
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
      else if (dragX >= SWIPE_DISTANCE) onFrontChange(behind[behind.length - 1]);
    }
    setDragX(0);
  };
  const dragging = dragX !== 0;

  return (
    <>
      <div
        className="relative touch-pan-y select-none transition-[height] duration-500 md:select-auto"
        style={{ maxWidth: isDesktop ? 590 : undefined, height: slots[0].height }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {currencies.map((c) => {
          const order = c === front ? 0 : behind.indexOf(c) + 1; // 0 = front, 1 = just behind, 2 = back …
          const slot = Math.min(order, 2);
          const isFront = slot === 0;
          const follow = isFront && dragging;
          return (
            <div
              key={c}
              className={`group absolute rounded-[28px] text-white ease-[cubic-bezier(0.22,1,0.36,1)] md:rounded-[30px] ${
                follow ? "transition-none" : "transition-[left,top,height,transform,box-shadow] duration-500"
              } ${isFront ? "shadow-money" : "md:hover:-translate-y-0.5"}`}
              style={{
                width,
                left: slots[slot].left,
                top: slots[slot].top,
                height: slots[slot].height,
                zIndex: 10 - order,
                visibility: order > 2 ? "hidden" : undefined,
                transform: follow ? `translateX(${dragX}px) rotate(${dragX / 40}deg)` : undefined,
              }}
            >
              {/* Backgrounds fade between front (bright) and behind (darker) colors,
                  over a solid base so the card is never see-through mid-fade. */}
              <div className={`absolute inset-0 rounded-[inherit] ${BEHIND_BG[1]}`} />
              <div className={`absolute inset-0 rounded-[inherit] bg-money transition-opacity duration-500 ${isFront ? "opacity-100" : "opacity-0"}`} />
              <div className={`absolute inset-0 rounded-[inherit] transition-opacity duration-500 ${BEHIND_BG[0]} ${slot === 1 ? "opacity-100" : "opacity-0"}`} />
              {/* Christmas: thin gold inner line and snow on the front card (nothing in other themes). */}
              {isFront && <GoldBorder inset={7} radius={isDesktop ? 23 : 21} />}
              {/* Forest: fir branches in the front card's corners (nothing in other themes). */}
              {isFront && <FirSprays key={`fir-${c}`} plan={[["tr", 120, true], ["bl", 90], ["br", 70]]} seed={11} />}

              {/* Front content */}
              <div
                aria-hidden={!isFront}
                className={`absolute inset-0 flex flex-col justify-between gap-2 px-5 py-[18px] transition-opacity duration-300 md:px-[26px] md:py-[22px] ${
                  isFront ? "opacity-100 delay-150" : "pointer-events-none opacity-0"
                }`}
              >
                <CardFace
                  currency={c}
                  spent={spent[c] ?? 0}
                  income={income[c] ?? 0}
                  periodLabel={periodLabel}
                  compact={!isDesktop}
                  monthLimit={monthLimits?.[c]}
                  onLimitClick={onLimitClick}
                  greetingSpace={newYear && !isDesktop}
                />
                {/* New Year: the greeting (phone) and the gift on the corner (nothing in other themes). */}
                {isFront && !isDesktop && <NyGreeting where="card" />}
              </div>
              {isFront && <NyGift />}
              {isFront && <SnowCap key={c} seed={11} />}

              {/* Edge content when behind: tap to bring forward */}
              {!isFront && (
                <button
                  type="button"
                  onClick={() => onFrontChange(c)}
                  aria-label={`Show ${currencyName(c)}`}
                  className="absolute inset-0 flex flex-col items-end justify-center gap-1 rounded-[inherit] pr-1.5 animate-in fade-in duration-300 md:px-[22px]"
                >
                  <span className="text-[15px] font-bold md:text-[22px]">{currencySymbol(c)}</span>
                  <MaskedAmount className="hidden text-[13px] opacity-85 md:block">{formatBare(spent[c] ?? 0, c)}</MaskedAmount>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Phone page dots */}
      {n > 1 && (
      <div className="relative mt-3 flex justify-center gap-1.5 md:hidden" role="tablist" aria-label="Currency cards">
        {currencies.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={c === front}
            aria-label={currencyName(c)}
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
      )}
    </>
  );
};

export default CurrencyCards;
