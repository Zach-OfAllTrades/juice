import type { HTMLAttributes } from 'react';
import { ChartTooltip, useChartHover } from '../../molecules/ChartTooltip';
import './DotSeries.css';

export interface DotSeriesPoint {
  id: string | number;
  /** Null leaves a gap (no dot), and the average skips it */
  value: number | null;
  /** Drawn as a ring instead of a filled dot, e.g. weekends */
  hollow?: boolean;
  /** Tooltip text and accessible name */
  label: string;
}

export interface DotSeriesProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Evenly spaced along the x axis, oldest first */
  points: DotSeriesPoint[];
  /** Value range of the y axis */
  domain: [number, number];
  /** Put low values at the top (e.g. earlier times of day) */
  invert?: boolean;
  yTicks?: { value: number; label: string }[];
  xLabels?: { index: number; label: string }[];
  /** Draws a rolling average over this many points (e.g. 7 for a weekly average) */
  averageWindow?: number;
  /** Dot color (default: the first categorical slot) */
  color?: string;
  onPointFocus?: (point: DotSeriesPoint | null) => void;
  hideTooltip?: boolean;
  /** Accessible name for the whole chart */
  ariaLabel: string;
}

const W = 540;
const H = 230;
const LEFT = 64;
const RIGHT = 16;
const TOP = 16;
const BOTTOM = 196;

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();

/** Smooth curve through points with horizontal tangents, suited to time series. */
function smoothPath(pts: [number, number][]) {
  if (pts.length === 0) return '';
  let d = `M${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    d += ` C${fmt(mx)} ${fmt(y0)} ${fmt(mx)} ${fmt(y1)} ${fmt(x1)} ${fmt(y1)}`;
  }
  return d;
}

/**
 * DotSeries — one dot per period on a value axis, with an optional rolling average line.
 * For a measurement taken once per day/week where each reading is worth hovering.
 *
 * @example
 * ```tsx
 * <DotSeries
 *   ariaLabel="Start time per day"
 *   domain={[330, 480]}
 *   invert
 *   averageWindow={7}
 *   points={[{ id: '2026-12-07', value: 372, label: 'Dec 7: 6:12am' }]}
 * />
 * ```
 */
export function DotSeries({
  points,
  domain,
  invert = false,
  yTicks = [],
  xLabels = [],
  averageWindow,
  color = 'var(--juice-chart-cat-1)',
  onPointFocus,
  hideTooltip = false,
  ariaLabel,
  className = '',
  ...props
}: DotSeriesProps) {
  const { frameProps, bind, hover, isActive } = useChartHover<DotSeriesPoint>({
    getKey: (p) => p.id,
    onChange: onPointFocus,
  });
  const [lo, hi] = domain;
  const t = (v: number) => (Math.min(Math.max(v, lo), hi) - lo) / (hi - lo || 1);
  const y = (v: number) => (invert ? TOP + t(v) * (BOTTOM - TOP) : BOTTOM - t(v) * (BOTTOM - TOP));
  const x = (i: number) =>
    LEFT + (points.length > 1 ? (i / (points.length - 1)) * (W - LEFT - RIGHT) : 0);

  const average: [number, number][] = [];
  if (averageWindow) {
    points.forEach((_, i) => {
      const window = points
        .slice(Math.max(0, i - averageWindow + 1), i + 1)
        .flatMap((p) => (p.value === null ? [] : [p.value]));
      if (window.length) average.push([x(i), y(window.reduce((a, v) => a + v, 0) / window.length)]);
    });
  }

  return (
    <div
      {...frameProps}
      className={[frameProps.className, 'juice-dotseries', className].filter(Boolean).join(' ')}
      style={{ color }}
      {...props}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: an <svg> can't be a <fieldset>; role="group" names the chart around its focusable marks */}
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={ariaLabel}>
        {yTicks.map((tick) => (
          <g key={tick.value}>
            <line
              className="juice-dotseries-grid"
              x1={LEFT - 16}
              x2={W - 8}
              y1={y(tick.value)}
              y2={y(tick.value)}
            />
            <text
              className="juice-dotseries-axis"
              x={LEFT - 24}
              y={y(tick.value)}
              textAnchor="end"
              dominantBaseline="middle"
            >
              {tick.label}
            </text>
          </g>
        ))}
        {xLabels.map((l) => (
          <text
            key={l.index}
            className="juice-dotseries-axis"
            x={x(l.index)}
            y={H - 8}
            textAnchor="middle"
          >
            {l.label}
          </text>
        ))}
        {average.length > 1 && <path className="juice-dotseries-average" d={smoothPath(average)} />}
        {points.map((p, i) =>
          p.value === null ? null : (
            <circle
              key={p.id}
              className={[
                'juice-dotseries-dot',
                p.hollow && 'juice-dotseries-dot--hollow',
                isActive(p) && 'juice-dotseries-dot--active',
              ]
                .filter(Boolean)
                .join(' ')}
              cx={x(i)}
              cy={y(p.value)}
              r={4.5}
              aria-label={p.label}
              {...bind(p)}
            />
          )
        )}
      </svg>
      {!hideTooltip && <ChartTooltip hover={hover} render={(p) => p.label} />}
    </div>
  );
}
