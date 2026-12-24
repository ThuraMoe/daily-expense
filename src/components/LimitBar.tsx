import MaskedAmount from "@/components/MaskedAmount";
import { formatMoney } from "@/utils/money";

interface LimitBarProps {
  /** What the limit is for, e.g. "Today" or "This month". */
  label: string;
  /** Amount spent (counted expenses only). */
  spent: number;
  /** The limit (greater than 0). */
  limit: number;
  /** Currency symbol of both amounts. */
  currency: string;
  /** Light text for coloured backgrounds (the History summary). */
  onColor?: boolean;
}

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

/**
 * LimitBar
 *
 * One spending limit: "Today  $12 of $20", a thin bar, and "$8 left" or "$3 over".
 * The bar is blue under 80%, orange from 80% and red when over. Amounts follow
 * "Hide amounts"; the bar and colour still show.
 *
 * @param {LimitBarProps} props
 */
const LimitBar = ({ label, spent, limit, currency, onColor }: LimitBarProps) => {
  const tone = limitTone(spent, limit);
  const pct = Math.min(100, Math.max(0, (spent / limit) * 100));
  const fill = tone === "over" ? "bg-warn" : tone === "near" ? "bg-[#f59e0b]" : onColor ? "bg-white" : "bg-blue";
  const track = onColor ? "bg-white/25" : "bg-panel";
  const toneText = tone === "over" ? (onColor ? "text-white" : "text-warn") : tone === "near" ? (onColor ? "text-white" : "text-[#c2410c] dark:text-[#fbbf24]") : onColor ? "text-white/90" : "text-muted-foreground";
  const rest = Math.abs(limit - spent);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className={`font-semibold ${onColor ? "text-white/90" : "text-muted-foreground"}`}>{label}</span>
        <span className="truncate font-bold">
          <MaskedAmount>{formatMoney(spent, currency)}</MaskedAmount>
          <span className={`font-semibold ${onColor ? "text-white/80" : "text-muted-foreground"}`}>
            {" "}
            of <MaskedAmount>{formatMoney(limit, currency)}</MaskedAmount>
          </span>
        </span>
      </div>
      <div
        role="meter"
        aria-label={`${label} spending limit`}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(spent, limit)}
        className={`h-2 overflow-hidden rounded-full ${track}`}
      >
        <div className={`h-full rounded-full ${fill}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-[13px] font-semibold ${toneText}`}>
        <MaskedAmount>{formatMoney(rest, currency)}</MaskedAmount> {tone === "over" ? "over" : "left"}
      </span>
    </div>
  );
};

export default LimitBar;
