import { useAppearance } from "@/context/AppearanceContext";

/**
 * ringTone
 *
 * How close spending is to a limit, for the ring on the money card: under 85%
 * "ok", 85% up to the limit "near", above it "over".
 *
 * @param {number} spent - Amount spent.
 * @param {number} limit - The limit (greater than 0).
 * @returns {"ok" | "near" | "over"} The tone.
 */
export function ringTone(spent: number, limit: number): "ok" | "near" | "over" {
  if (spent > limit + 0.004) return "over";
  if (spent >= limit * 0.85) return "near";
  return "ok";
}

/** Arc colour per tone, readable on the blue money gradient. */
const ARC = { ok: "#ffffff", near: "#ffc04d", over: "#ff7a9c" };
/** Arc colors in the Christmas theme: warm cream when close, gold when over (on the burgundy card). */
const ARC_CHRISTMAS = { ok: "#ffffff", near: "#ffd8a0", over: "#e9c46a" };
/** Arc colors in the Forest theme: honey when close, coral when over (on the moss card). */
const ARC_FOREST = { ok: "#ffffff", near: "#ecc36b", over: "#ee8a7f" };
/** New Year: gold near the limit (the guide's `--ring-near`), soft pink over it, on the purple card. */
const ARC_NEWYEAR = { ok: "#ffffff", near: "#f5b73b", over: "#ff8fb8" };

/** Radius and stroke of the ring, in the 104 × 104 view box. */
const R = 44;
const STROKE = 10;
const CIRC = 2 * Math.PI * R;

interface LimitRingProps {
  /** Amount spent (counted expenses only). */
  spent: number;
  /** The monthly limit (greater than 0). */
  limit: number;
  /** Opens the spending limits window. */
  onClick?: () => void;
  /** Size classes for the ring (width and height). */
  className?: string;
}

/**
 * LimitRing
 *
 * A round progress ring for the monthly limit on the Home money card. The arc
 * starts at the top and fills spent / limit of the circle (full when over), white
 * under 85%, amber up to the limit and pink above it (Christmas: cream and gold; Forest: honey and coral). The centre shows the
 * percentage used, with "of limit" under it when over 100%. The percentage is not
 * money, so it stays visible while amounts are hidden. Tapping it opens the
 * spending limits window.
 *
 * @param {LimitRingProps} props
 */
const LimitRing = ({ spent, limit, onClick, className = "size-[104px]" }: LimitRingProps) => {
  const tone = ringTone(spent, limit);
  const { active } = useAppearance();
  const arcs = active === "christmas" ? ARC_CHRISTMAS : active === "forest" ? ARC_FOREST : active === "newyear" ? ARC_NEWYEAR : ARC;
  const ratio = Math.max(0, spent / limit);
  const pct = Math.round(ratio * 100);
  const dash = Math.min(1, ratio) * CIRC;
  const over = tone === "over";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Monthly limit, ${pct}% used. Change spending limits`}
      className={`flex-none rounded-full outline-offset-2 ${className}`}
    >
      <svg viewBox="0 0 104 104" className="block size-full" aria-hidden="true" data-tone={tone}>
        <circle cx="52" cy="52" r={R} fill="none" stroke="rgb(255 255 255 / 0.22)" strokeWidth={STROKE} />
        {dash > 0 && (
          <circle
            cx="52"
            cy="52"
            r={R}
            fill="none"
            stroke={arcs[tone]}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${CIRC}`}
            transform="rotate(-90 52 52)"
            className="transition-[stroke-dasharray] duration-500"
          />
        )}
        <text
          x="52"
          y={over ? 50 : 52}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#fff"
          fontWeight="700"
          fontSize={pct >= 1000 ? 18 : 23}
          letterSpacing="-0.5"
        >
          {pct}%
        </text>
        {over && (
          <text x="52" y="69" textAnchor="middle" dominantBaseline="central" fill="#fff" fillOpacity="0.85" fontWeight="600" fontSize="11">
            of limit
          </text>
        )}
      </svg>
    </button>
  );
};

export default LimitRing;
