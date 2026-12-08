import type { HTMLAttributes, ReactNode } from 'react';
import { ChartTooltip, useChartHover } from '../../molecules/ChartTooltip';
import './StackedBars.css';

export interface StackedBarSegment {
  id: string | number;
  label: string;
  value: number;
  color: string;
}

export interface StackedBarRow {
  id: string | number;
  label: ReactNode;
  segments: StackedBarSegment[];
  /** Text at the end of the row, e.g. the formatted total */
  valueLabel?: ReactNode;
}

export interface StackedBarsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  rows: StackedBarRow[];
  formatValue?: (value: number) => string;
  /** Accessible name for the whole chart */
  ariaLabel: string;
}

type Hovered = { row: StackedBarRow; segment: StackedBarSegment };

/**
 * StackedBars — one thin horizontal bar per row, split into colored segments, all on one
 * shared scale so rows compare by length. Good for "this item, broken down by group".
 *
 * @example
 * ```tsx
 * <StackedBars
 *   ariaLabel="Tag use by category"
 *   rows={[{ id: 'deep', label: 'deep work', valueLabel: '9h',
 *     segments: [{ id: 'w', label: 'Work', value: 240, color: 'var(--juice-chart-cat-1)' }] }]}
 * />
 * ```
 */
export function StackedBars({
  rows,
  formatValue = (v) => String(v),
  ariaLabel,
  className = '',
  ...props
}: StackedBarsProps) {
  const { frameProps, bind, hover, isActive } = useChartHover<Hovered>({
    getKey: (h) => `${h.row.id}:${h.segment.id}`,
  });
  const max = Math.max(1, ...rows.map((r) => r.segments.reduce((a, s) => a + s.value, 0)));

  return (
    // biome-ignore lint/a11y/useSemanticElements: a <fieldset> would imply form controls; role="group" just names the chart around its focusable segments
    <div
      role="group"
      aria-label={ariaLabel}
      {...frameProps}
      className={[frameProps.className, 'juice-stacked-bars', className].filter(Boolean).join(' ')}
      {...props}
    >
      {rows.map((row) => (
        <div key={row.id} className="juice-stacked-bars-row">
          <span className="juice-stacked-bars-label">{row.label}</span>
          <div className="juice-stacked-bars-track">
            {row.segments
              .filter((s) => s.value > 0)
              .map((s) => {
                const h: Hovered = { row, segment: s };
                return (
                  <div
                    key={s.id}
                    className={[
                      'juice-stacked-bars-segment',
                      isActive(h) && 'juice-stacked-bars-segment--active',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{ width: `${(s.value / max) * 100}%`, background: s.color }}
                    aria-label={`${s.label}: ${formatValue(s.value)}`}
                    {...bind(h)}
                  />
                );
              })}
          </div>
          <span className="juice-stacked-bars-value">{row.valueLabel}</span>
        </div>
      ))}
      <ChartTooltip
        hover={hover}
        render={({ segment }) => (
          <>
            <strong>{segment.label}</strong> · {formatValue(segment.value)}
          </>
        )}
      />
    </div>
  );
}
