import MaskedAmount from "@/components/MaskedAmount";
import { formatMoney } from "@/utils/money";

/**
 * limitTone
 *
 * How close spending is to a limit: under 80% "ok", 80% up to the limit "near",
 * above it "over".
 *
 * @param {number} spent - Amount spent.
 * @param {number} limit - The limit.
 * @returns {"ok" | "near" | "over"} The tone.
 */
export function limitTone(spent: number, limit: number): "ok" | "near" | "over" {
  if (spent > limit + 0.004) return "over";
  if (spent >= limit * 0.8) return "near";
  return "ok";
}

interface CardLimitBarProps {
  /** e.g. "Monthly limit" or "Daily limit". */
  label: string;
  /** Amount spent (counted expenses only). */
  spent: number;
  /** The limit (greater than 0). */
  limit: number;
  /** Currency symbol of both amounts. */
  currency: string;
  /** When given, the bar is a button (opens the limits window). */
  onClick?: () => void;
}

/**
 * CardLimitBar
 *
 * A spending limit inside a blue money card: "Monthly limit $900.00 … $23.00 left"
 * over a thin white bar. The bar turns yellow from 80% and pink when over. Amounts
 * follow "Hide amounts"; the bar still shows.
 *
 * @param {CardLimitBarProps} props
 */
const CardLimitBar = ({ label, spent, limit, currency, onClick }: CardLimitBarProps) => {
  const tone = limitTone(spent, limit);
  const pct = Math.min(100, Math.max(0, (spent / limit) * 100));
  const fill = tone === "over" ? "bg-[#ff8fab]" : tone === "near" ? "bg-[#ffc04d]" : "bg-white";
  const rest = Math.abs(limit - spent);
  const body = (
    <>
      <span className="flex items-baseline justify-between gap-2 text-[13px] font-semibold">
        <span className="truncate">
          {label} <MaskedAmount>{formatMoney(limit, currency)}</MaskedAmount>
        </span>
        <span className="flex-none">
          <MaskedAmount>{formatMoney(rest, currency)}</MaskedAmount> {tone === "over" ? "over" : "left"}
        </span>
      </span>
      <span
        role="meter"
        aria-label={`${label} in ${currency}`}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(spent, limit)}
        className="block h-1.5 overflow-hidden rounded-full bg-white/25"
      >
        <span className={`block h-full rounded-full ${fill}`} style={{ width: `${pct}%` }} />
      </span>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} aria-label={`Change spending limits (${label})`} className="flex w-full flex-col gap-1.5 text-left">
      {body}
    </button>
  ) : (
    <div className="flex flex-col gap-1.5">{body}</div>
  );
};

interface TileLimitProps {
  /** Amount spent. */
  spent: number;
  /** The limit (greater than 0). */
  limit: number;
  /** Currency symbol. */
  currency: string;
}

/**
 * TileLimit
 *
 * A limit inside a small stat tile: "of $40.00" (or "$12.00 over $40.00" in red)
 * and a thin bar (blue, orange from 80%, red when over).
 *
 * @param {TileLimitProps} props
 */
export const TileLimit = ({ spent, limit, currency }: TileLimitProps) => {
  const tone = limitTone(spent, limit);
  const pct = Math.min(100, Math.max(0, (spent / limit) * 100));
  const fill = tone === "over" ? "bg-warn" : tone === "near" ? "bg-[#f59e0b]" : "bg-blue";
  return (
    <>
      <span className={`truncate text-xs font-semibold md:text-[13px] ${tone === "over" ? "text-warn" : "text-muted-foreground"}`}>
        {tone === "over" ? (
          <>
            <MaskedAmount>{formatMoney(spent - limit, currency)}</MaskedAmount> over{" "}
            <MaskedAmount>{formatMoney(limit, currency)}</MaskedAmount>
          </>
        ) : (
          <>
            of <MaskedAmount>{formatMoney(limit, currency)}</MaskedAmount>
          </>
        )}
      </span>
      <span
        role="meter"
        aria-label={`Daily limit in ${currency}`}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(spent, limit)}
        data-bar-track
        className="mt-2 block h-[5px] overflow-hidden rounded-full bg-panel"
      >
        <span className={`block h-full rounded-full ${fill}`} style={{ width: `${pct}%` }} />
      </span>
    </>
  );
};

export default CardLimitBar;
