import type { HTMLAttributes, ReactNode } from 'react';
import { ChartTooltip, useChartHover } from '../../molecules/ChartTooltip';
import './CalendarHeatmap.css';

export interface HeatmapDay {
  /** ISO date, YYYY-MM-DD */
  date: string;
  /** Null for a day with no data (drawn as an empty cell) */
  value: number | null;
  /** Not yet happened: drawn as an outline only */
  future?: boolean;
  /** Adds a small dot to the cell, for a yes/no fact about the day */
  marked?: boolean;
  /** Tooltip text and accessible name */
  label: string;
}

export interface CalendarHeatmapProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Consecutive days, oldest first */
  days: HeatmapDay[];
  /** Upper bounds of the first four of five ramp steps (default: even steps of 0–1) */
  thresholds?: [number, number, number, number];
  /** Day to outline, e.g. today */
  highlightDate?: string;
  /** Called when the hovered or focused day changes */
  onDayFocus?: (day: HeatmapDay | null) => void;
  /** Hide the built-in tooltip (when the app shows day details elsewhere) */
  hideTooltip?: boolean;
  /** Legend text for the ends of the ramp (default "Less" / "More") */
  rampLabels?: [ReactNode, ReactNode];
  /** Legend text for the dot, if any days are marked */
  markLabel?: ReactNode;
  /** Accessible name for the whole chart */
  ariaLabel: string;
}

const CELL = 24;
const STEP = 28;
const LEFT = 34;
const TOP = 22;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_LABELS: [number, string][] = [
  [0, 'Mon'],
  [2, 'Wed'],
  [4, 'Fri'],
  [6, 'Sun'],
];

/** Parse YYYY-MM-DD as a UTC date, so weekdays don't shift with the viewer's time zone. */
const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
/** Monday = 0 … Sunday = 6 */
const weekday = (d: Date) => (d.getUTCDay() + 6) % 7;

/**
 * CalendarHeatmap — days as cells, weeks as columns, weekdays as rows (Monday first), with
 * the value on the sequential ramp. A dot can flag days where something was true.
 *
 * @example
 * ```tsx
 * <CalendarHeatmap
 *   ariaLabel="Completion by day"
 *   days={[{ date: '2026-12-07', value: 0.8, label: 'Dec 7: 80%' }]}
 *   highlightDate="2026-12-07"
 * />
 * ```
 */
export function CalendarHeatmap({
  days,
  thresholds = [0.2, 0.4, 0.6, 0.8],
  highlightDate,
  onDayFocus,
  hideTooltip = false,
  rampLabels = ['Less', 'More'],
  markLabel,
  ariaLabel,
  className = '',
  ...props
}: CalendarHeatmapProps) {
  const { frameProps, bind, hover, isActive } = useChartHover<HeatmapDay>({
    getKey: (d) => d.date,
    onChange: onDayFocus,
  });

  const first = days.length ? weekday(parse(days[0].date)) : 0;
  const cells = days.map((day, i) => {
    const slot = first + i;
    return { day, col: Math.floor(slot / 7), row: slot % 7, date: parse(day.date) };
  });
  const weeks = cells.length ? cells[cells.length - 1].col + 1 : 0;
  const months = cells.filter((c, i) => i === 0 || c.date.getUTCDate() === 1);

  const step = (v: number) => {
    const i = thresholds.findIndex((t) => v < t);
    return (i === -1 ? 4 : i) + 1;
  };

  const width = LEFT + weeks * STEP;
  const height = TOP + 7 * STEP;

  return (
    <div
      {...frameProps}
      className={[frameProps.className, 'juice-heatmap', className].filter(Boolean).join(' ')}
      {...props}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: an <svg> can't be a <fieldset>; role="group" names the chart around its focusable marks */}
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label={ariaLabel}>
        {months.map((c) => (
          <text key={c.day.date} className="juice-heatmap-axis" x={LEFT + c.col * STEP} y={11}>
            {MONTHS[c.date.getUTCMonth()]}
          </text>
        ))}
        {WEEKDAY_LABELS.map(([row, label]) => (
          <text
            key={label}
            className="juice-heatmap-axis"
            x={0}
            y={TOP + row * STEP + CELL / 2}
            dominantBaseline="middle"
          >
            {label}
          </text>
        ))}
        {cells.map(({ day, col, row }) => {
          const x = LEFT + col * STEP;
          const y = TOP + row * STEP;
          return (
            <g key={day.date}>
              <rect
                className={[
                  'juice-heatmap-cell',
                  day.future
                    ? 'juice-heatmap-cell--future'
                    : day.value === null
                      ? 'juice-heatmap-cell--empty'
                      : `juice-heatmap-cell--step-${step(day.value)}`,
                  day.date === highlightDate && 'juice-heatmap-cell--highlight',
                  isActive(day) && 'juice-heatmap-cell--active',
                ]
                  .filter(Boolean)
                  .join(' ')}
                x={x}
                y={y}
                width={CELL}
                height={CELL}
                rx={5}
                aria-label={day.label}
                {...bind(day)}
              />
              {day.marked && !day.future && (
                <circle className="juice-heatmap-mark" cx={x + CELL - 5} cy={y + 5} r={2.6} />
              )}
            </g>
          );
        })}
      </svg>
      <div className="juice-heatmap-legend">
        <span>{rampLabels[0]}</span>
        {[1, 2, 3, 4, 5].map((s) => (
          <span
            key={s}
            className="juice-heatmap-swatch"
            style={{ background: `var(--juice-chart-seq-${s})` }}
          />
        ))}
        <span>{rampLabels[1]}</span>
        {markLabel && (
          <span className="juice-heatmap-legend-mark">
            <span className="juice-heatmap-legend-dot" />
            {markLabel}
          </span>
        )}
      </div>
      {!hideTooltip && <ChartTooltip hover={hover} render={(d) => d.label} />}
    </div>
  );
}
