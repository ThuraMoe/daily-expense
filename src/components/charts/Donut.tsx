export interface DonutSlice {
  label: string;
  value: number;
  /** CSS color (hex or var(...)). */
  color: string;
}

interface DonutProps {
  slices: DonutSlice[];
  /** Outer size in px. */
  size?: number;
  /** Text in the middle (e.g. the total). */
  center?: React.ReactNode;
  /** Small label under the center text. */
  centerLabel?: string;
}

/**
 * Donut
 *
 * Hand-written SVG donut chart: a 44px-thick ring (at 196px size) with small gaps
 * between segments, starting at 12 o'clock and going clockwise.
 *
 * @param {DonutProps} props
 */
const Donut = ({ slices, size = 196, center, centerLabel }: DonutProps) => {
  const R = 74;
  const STROKE = 44;
  const C = 2 * Math.PI * R;
  const total = slices.reduce((s, x) => s + x.value, 0);
  const visible = slices.filter((s) => s.value > 0);
  const gap = visible.length > 1 ? 4 : 0;
  let offset = 0;

  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      <svg viewBox="0 0 196 196" width={size} height={size} role="img" aria-label="Spending by category">
        {total === 0 ? (
          <circle cx="98" cy="98" r={R} fill="none" stroke="var(--panel)" strokeWidth={STROKE} />
        ) : (
          visible.map((s) => {
            const len = (s.value / total) * C;
            const dash = Math.max(0, len - gap);
            const el = (
              <circle
                key={s.label}
                cx="98"
                cy="98"
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth={STROKE}
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 98 98)"
              />
            );
            offset += len;
            return el;
          })
        )}
      </svg>
      {(center || centerLabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {center && <span className="text-lg font-bold leading-tight">{center}</span>}
          {centerLabel && <span className="text-xs text-muted-foreground">{centerLabel}</span>}
        </div>
      )}
    </div>
  );
};

export default Donut;
