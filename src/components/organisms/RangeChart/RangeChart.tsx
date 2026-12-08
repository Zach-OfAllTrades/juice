import { type HTMLAttributes, type ReactNode, useId } from 'react';
import { ChartTooltip, useChartHover } from '../../molecules/ChartTooltip';
import './RangeChart.css';

export interface RangeRow {
  id: string | number;
  label: string;
  /** The range, e.g. a planned time block */
  start: number;
  end: number;
  color: string;
  /** A point to compare with the range, e.g. when it actually finished; omit or null for none */
  marker?: number | null;
  /** Hatch the range, e.g. to show it never got a marker */
  hatched?: boolean;
  /** Short text after the row, e.g. "+12m" or "missed" */
  annotation?: ReactNode;
  /** Draw the annotation in full-strength text instead of muted */
  emphasis?: boolean;
  /** Tooltip content; defaults to the label */
  tooltip?: ReactNode;
}

export interface RangeChartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  rows: RangeRow[];
  /** Axis range, low end on the left */
  domain: [number, number];
  ticks?: { at: number; label: string }[];
  onRowFocus?: (row: RangeRow | null) => void;
  hideTooltip?: boolean;
  /** Accessible name for the whole chart */
  ariaLabel: string;
}

const W = 1110;
const LEFT = 210;
const RIGHT = 1090;
const TOP = 46;
const ROW = 43;

/**
 * RangeChart — one row per item: a bar for a range and, optionally, a marker to compare it with,
 * joined by a line (dashed when the marker runs past the range's end). Built for plan vs actual
 * (a planned block and when it was really done) but knows nothing about time or tasks.
 *
 * @example
 * ```tsx
 * <RangeChart
 *   ariaLabel="Planned vs actual"
 *   domain={[360, 900]}
 *   rows={[{ id: 1, label: 'Standup', start: 540, end: 570, marker: 582, color: 'var(--juice-chart-cat-1)', annotation: '+12m' }]}
 * />
 * ```
 */
export function RangeChart({
  rows,
  domain,
  ticks = [],
  onRowFocus,
  hideTooltip = false,
  ariaLabel,
  className = '',
  ...props
}: RangeChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { frameProps, bind, hover, isActive } = useChartHover<RangeRow>({
    getKey: (r) => r.id,
    onChange: onRowFocus,
  });
  const [lo, hi] = domain;
  const x = (v: number) =>
    LEFT + ((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo || 1)) * (RIGHT - LEFT);
  const height = TOP + rows.length * ROW - 12;

  return (
    <div
      {...frameProps}
      className={[frameProps.className, 'juice-range-chart', className].filter(Boolean).join(' ')}
      {...props}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: an <svg> can't be a <fieldset>; role="group" names the chart around its focusable rows */}
      <svg viewBox={`0 0 ${W} ${height}`} role="group" aria-label={ariaLabel}>
        <defs>
          <pattern
            id={`${uid}-hatch`}
            width={6}
            height={6}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width={1.6} height={6} className="juice-range-chart-hatch-line" />
          </pattern>
        </defs>
        {ticks.map((t) => (
          <g key={t.at}>
            <line
              className="juice-range-chart-grid"
              x1={x(t.at)}
              x2={x(t.at)}
              y1={22}
              y2={height - 2}
            />
            <text className="juice-range-chart-axis" x={x(t.at)} y={12}>
              {t.label}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const y = TOP + i * ROW;
          const sx = x(r.start);
          const ex = x(r.end);
          const mx = r.marker === null || r.marker === undefined ? null : x(r.marker);
          const over = mx !== null && mx > ex;
          return (
            <g
              key={r.id}
              className={['juice-range-chart-row', isActive(r) && 'juice-range-chart-row--active']
                .filter(Boolean)
                .join(' ')}
              style={{ color: r.color }}
            >
              <rect
                className="juice-range-chart-band"
                x={0}
                y={y - 20}
                width={W}
                height={40}
                rx={8}
              />
              <foreignObject x={8} y={y - 12} width={LEFT - 24} height={24}>
                <div className="juice-range-chart-label">{r.label}</div>
              </foreignObject>
              <rect
                className="juice-range-chart-bar"
                x={sx}
                y={y - 9}
                width={Math.max(ex - sx, 2)}
                height={18}
                rx={4}
              />
              {r.hatched && (
                <rect
                  x={sx}
                  y={y - 9}
                  width={Math.max(ex - sx, 2)}
                  height={18}
                  rx={4}
                  style={{ fill: `url(#${uid}-hatch)` }}
                  pointerEvents="none"
                />
              )}
              {mx !== null && (
                <>
                  <line
                    className={['juice-range-chart-link', over && 'juice-range-chart-link--over']
                      .filter(Boolean)
                      .join(' ')}
                    x1={ex}
                    x2={mx}
                    y1={y}
                    y2={y}
                  />
                  <circle className="juice-range-chart-marker" cx={mx} cy={y} r={6} />
                </>
              )}
              {r.annotation !== undefined && (
                <text
                  className={[
                    'juice-range-chart-annotation',
                    r.emphasis && 'juice-range-chart-annotation--emphasis',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  x={Math.max(mx ?? ex, ex) + 12}
                  y={y}
                >
                  {r.annotation}
                </text>
              )}
              <rect
                className="juice-range-chart-hit"
                x={0}
                y={y - 20}
                width={W}
                height={40}
                aria-label={r.label}
                {...bind(r)}
              />
            </g>
          );
        })}
      </svg>
      {!hideTooltip && <ChartTooltip hover={hover} render={(r) => r.tooltip ?? r.label} />}
    </div>
  );
}
