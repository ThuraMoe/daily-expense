import { useId, useMemo, useState } from "react";

import { maskText } from "@/components/MaskedAmount";
import { useMask } from "@/context/MaskContext";

export interface LinePoint {
  /** Label under the x axis, e.g. the day number. */
  label: string;
  /** Value at this point. */
  value: number;
  /** Tooltip text for this point, e.g. "$12.50 · 14 Dec". */
  tip: string;
}

interface LineChartProps {
  points: LinePoint[];
  /** Height of the chart area in px (labels are added below). */
  height?: number;
  /** Index of the point to show the tooltip for when nothing is hovered (e.g. today). */
  defaultIndex?: number;
  /** Show only every n-th x label (others stay empty). */
  labelEvery?: number;
  /** Extra things drawn on the line, under the tooltip (theme decoration). Gets each point:
   *  across the chart in percent and down from the top in px. */
  overlay?: (pts: { x: number; y: number }[]) => React.ReactNode;
}

/**
 * smoothPath
 *
 * Builds a smooth SVG path through the points (monotone cubic curve, so the
 * line never dips below zero between two zero days).
 *
 * @param {{x:number;y:number}[]} pts - Points in SVG coordinates.
 * @returns {string} The SVG path "d" value.
 */
function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0].x},${pts[0].y}`;
  const n = pts.length;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x);
    slope.push((pts[i + 1].y - pts[i].y) / (dx[i] || 1));
  }
  const tangent: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    tangent.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2);
  }
  tangent.push(slope[n - 2]);
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i].x + h},${pts[i].y + tangent[i] * h} ${pts[i + 1].x - h},${
      pts[i + 1].y - tangent[i + 1] * h
    } ${pts[i + 1].x},${pts[i + 1].y}`;
  }
  return d;
}

/**
 * LineChart
 *
 * Hand-written SVG line chart: 3px violet line, soft violet fill fading down,
 * no grid lines, labels under the x axis and a dark tooltip pill. Hover or tap
 * a point to move the tooltip. The tooltip is blurred when amounts are hidden.
 * Scales to the width of its container.
 *
 * @param {LineChartProps} props
 */
const LineChart = ({ points, height = 200, defaultIndex, labelEvery = 1, overlay }: LineChartProps) => {
  const { masked } = useMask();
  const gradientId = useId();
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const padTop = 44;
  const padBottom = 8;

  const coords = useMemo(() => {
    const max = Math.max(1, ...points.map((p) => p.value));
    const step = points.length > 1 ? W / (points.length - 1) : 0;
    return points.map((p, i) => ({
      x: points.length > 1 ? i * step : W / 2,
      y: padTop + (height - padTop - padBottom) * (1 - p.value / max),
    }));
  }, [points, height]);

  if (points.length === 0) return null;

  const line = smoothPath(coords);
  const area = `${line} L${coords[coords.length - 1].x},${height} L${coords[0].x},${height} Z`;
  const active = hover ?? defaultIndex ?? points.length - 1;
  const a = coords[Math.min(active, coords.length - 1)];
  const tipLeftPct = (a.x / W) * 100;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height }}
        role="img"
        aria-label="Daily spending line chart"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-violet)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--chart-violet)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradientId})`} />
        <path
          d={line}
          fill="none"
          stroke="var(--chart-violet)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1={a.x}
          x2={a.x}
          y1={a.y}
          y2={height}
          stroke="var(--chart-violet)"
          strokeWidth={1}
          strokeDasharray="3 4"
          vectorEffect="non-scaling-stroke"
          opacity={0.5}
        />
        {/* Invisible hover bands, one per point */}
        {coords.map((c, i) => {
          const half = coords.length > 1 ? W / (coords.length - 1) / 2 : W / 2;
          // Kept inside the chart: with few points (a range of months) the end bands
          // would reach past the edges and make the page wider than a phone screen.
          const x0 = Math.max(0, c.x - half);
          const x1 = Math.min(W, c.x + half);
          return (
            <rect
              key={i}
              x={x0}
              y={0}
              width={Math.max(0, x1 - x0)}
              height={height}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
              onClick={() => setHover(i)}
            />
          );
        })}
      </svg>
      {overlay?.(coords.map((c) => ({ x: (c.x / W) * 100, y: c.y })))}
      {/* Point dot (HTML so it stays round when the SVG stretches) */}
      <span
        className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-card bg-chart-violet"
        style={{ left: `${tipLeftPct}%`, top: a.y }}
      />
      {/* Tooltip pill */}
      <span
        className="pointer-events-none absolute whitespace-nowrap rounded-full bg-inverse px-3 py-1.5 text-[13px] font-semibold text-inverse-foreground"
        style={{
          left: `clamp(0px, calc(${tipLeftPct}% - 60px), calc(100% - 140px))`,
          top: Math.max(0, a.y - 40),
        }}
      >
        <span>
          {masked
            ? (() => {
                // Hide only the amount; keep the date after " · ".
                const [amount, ...rest] = points[active].tip.split(" · ");
                return (
                  <>
                    {maskText(amount)}
                    {rest.length > 0 && ` · ${rest.join(" · ")}`}
                  </>
                );
              })()
            : points[active].tip}
        </span>
      </span>
      {/* X labels */}
      {/* The first label starts at the left edge and the last ends at the right edge,
          so long labels never reach past the chart; the others are centred. Every
          labelEvery-th label is shown; with gaps, one too close to the last is skipped. */}
      <div className="mt-2 flex h-[18px] justify-between text-[13px] leading-[18px] text-muted-foreground">
        {points.map((p, i) => {
          const last = i === points.length - 1;
          const anchor = i === 0 && !last ? "left-0" : last && points.length > 1 ? "right-0" : "left-0 -translate-x-1/2";
          const near = labelEvery > 1 ? Math.max(2, labelEvery / 2) : 1;
          return (
            <span key={i} className="relative w-0 flex-none">
              <span className={`absolute top-0 whitespace-nowrap ${anchor}`}>
                {last || (i % labelEvery === 0 && points.length - 1 - i >= near) ? p.label : ""}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

export default LineChart;
