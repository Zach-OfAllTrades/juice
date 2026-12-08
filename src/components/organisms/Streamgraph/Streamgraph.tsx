import type { HTMLAttributes, ReactNode } from 'react';
import { ChartTooltip, useChartHover } from '../../molecules/ChartTooltip';
import './Streamgraph.css';

export interface StreamSeries {
  id: string | number;
  label: string;
  color: string;
  /** One value per x position */
  values: number[];
}

export interface StreamgraphProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** One label per x position; `muted` dims it (e.g. weekends) */
  x: { label: string; muted?: boolean }[];
  /** Stacked top to bottom in this order (the tooltip lists them the same way) */
  series: StreamSeries[];
  formatValue?: (value: number) => string;
  /** Heading for the hovered column, defaults to its x label */
  formatColumn?: (index: number) => ReactNode;
  onColumnFocus?: (index: number | null) => void;
  /** Accessible name for the whole chart */
  ariaLabel: string;
}

const W = 640;
const H = 270;
const LEFT = 20;
const PLOT_RIGHT = 556;
const LABEL_X = 572;
const MID = 122;
const BAND = 200;
const AXIS_Y = 260;

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();

/** Smooth curve through points with horizontal tangents, suited to time series. */
function smooth(pts: [number, number][]) {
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
 * Streamgraph — stacked, smoothed areas centered on a middle line, so the overall shape and
 * each layer's share over time read together. Hover a column for every series' value there.
 *
 * @example
 * ```tsx
 * <Streamgraph
 *   ariaLabel="Minutes per category per day"
 *   x={[{ label: 'Mon' }, { label: 'Tue' }]}
 *   series={[{ id: 'a', label: 'Work', color: 'var(--juice-chart-cat-1)', values: [120, 90] }]}
 * />
 * ```
 */
export function Streamgraph({
  x,
  series,
  formatValue = (v) => String(v),
  formatColumn,
  onColumnFocus,
  ariaLabel,
  className = '',
  ...props
}: StreamgraphProps) {
  const { frameProps, bind, hover } = useChartHover<number>({
    anchor: 'pointer',
    onChange: onColumnFocus,
  });
  const n = x.length;
  const step = n > 1 ? (PLOT_RIGHT - LEFT) / (n - 1) : 0;
  const px = (i: number) => LEFT + i * step;
  const totals = x.map((_, i) => series.reduce((a, s) => a + (s.values[i] ?? 0), 0));
  const scale = BAND / Math.max(1, ...totals);

  const layers =
    n > 1
      ? series.map((s, si) => {
          const bottoms: [number, number][] = [];
          const tops: [number, number][] = [];
          x.forEach((_, i) => {
            const base = MID - (totals[i] * scale) / 2;
            const below = series.slice(0, si).reduce((a, o) => a + (o.values[i] ?? 0), 0) * scale;
            bottoms.push([px(i), base + below]);
            tops.push([px(i), base + below + (s.values[i] ?? 0) * scale]);
          });
          const last = n - 1;
          return {
            s,
            d: `${smooth(bottoms)} ${smooth([...tops].reverse()).replace(/^M/, 'L')} Z`,
            labelY: (bottoms[last][1] + tops[last][1]) / 2,
            labelRoom: tops[last][1] - bottoms[last][1],
          };
        })
      : [];

  const active = hover.item;

  return (
    <div
      {...frameProps}
      className={[frameProps.className, 'juice-stream', className].filter(Boolean).join(' ')}
      {...props}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: an <svg> can't be a <fieldset>; role="group" names the chart around its focusable columns */}
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={ariaLabel}>
        {layers.map((l) => (
          <path key={l.s.id} className="juice-stream-layer" d={l.d} style={{ fill: l.s.color }} />
        ))}
        {layers
          .filter((l) => l.labelRoom >= 14)
          .map((l) => (
            <text key={l.s.id} className="juice-stream-label" x={LABEL_X} y={l.labelY}>
              {l.s.label}
            </text>
          ))}
        {active !== null && (
          <line
            className="juice-stream-crosshair"
            x1={0}
            x2={0}
            y1={10}
            y2={236}
            style={{ transform: `translateX(${px(active)}px)` }}
          />
        )}
        {x.map((col, i) => (
          <text
            key={`${col.label}-${px(i)}`}
            className={['juice-stream-axis', col.muted && 'juice-stream-axis--muted']
              .filter(Boolean)
              .join(' ')}
            x={px(i)}
            y={AXIS_Y}
          >
            {col.label}
          </text>
        ))}
        {x.map((col, i) => (
          <rect
            key={`hit-${col.label}-${px(i)}`}
            className="juice-stream-hit"
            x={px(i) - step / 2}
            y={0}
            width={Math.max(step, 1)}
            height={245}
            aria-label={`${col.label}: ${series.map((s) => `${s.label} ${formatValue(s.values[i] ?? 0)}`).join(', ')}`}
            {...bind(i)}
          />
        ))}
      </svg>
      <ChartTooltip
        hover={hover}
        render={(i) => (
          <div className="juice-stream-tip">
            <strong>{formatColumn ? formatColumn(i) : x[i]?.label}</strong>
            {series.map((s) => (
              <span key={s.id} className="juice-stream-tip-row">
                <span className="juice-stream-tip-swatch" style={{ background: s.color }} />
                {s.label}
                <span className="juice-stream-tip-value">{formatValue(s.values[i] ?? 0)}</span>
              </span>
            ))}
          </div>
        )}
      />
    </div>
  );
}
