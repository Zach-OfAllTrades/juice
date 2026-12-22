import { type HTMLAttributes, type KeyboardEvent, type ReactNode, useRef } from 'react';
import { ChartTooltip, useChartHover } from '../../molecules/ChartTooltip';
import { useFrameWidth } from '../../molecules/ChartTooltip/useFrameWidth';
import './DotStrip.css';

/**
 * How one occurrence is drawn:
 * `filled` (happened), `open` (didn't happen), `dashed` (pending), `void` (deliberately
 * skipped, a small neutral dot) and `future` (not yet due, a faint ring).
 */
export type DotState = 'filled' | 'open' | 'dashed' | 'void' | 'future';

export interface DotStripCell {
  state: DotState;
  /** Tooltip text and accessible name */
  label: string;
}

export interface DotStripRow {
  id: string | number;
  label: ReactNode;
  sublabel?: ReactNode;
  /** Headline number at the end of the row, e.g. a rate */
  value?: ReactNode;
  /** Secondary text after the value, e.g. a count */
  meta?: ReactNode;
  color: string;
  /** One entry per column; null where the row has no occurrence */
  cells: (DotStripCell | null)[];
}

export interface DotStripProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  rows: DotStripRow[];
  /** Labels over chosen columns (e.g. the start of each week), with a faint divider */
  columnLabels?: { column: number; label: string }[];
  /** Column to shade, e.g. today */
  highlightColumn?: number;
  /** Width of one column in px (default 17). With `fill`, the narrowest a column gets. */
  cellSize?: number;
  /**
   * Widen the columns so the dots span the container, instead of keeping `cellSize` and
   * leaving the rest of the row empty. The dots stay the same size; only the spacing grows.
   */
  fill?: boolean;
  /** Makes dots buttons (click, Enter or Space), e.g. to open the occurrence */
  onCellClick?: (row: DotStripRow, column: number) => void;
  /** Accessible name for the whole chart */
  ariaLabel: string;
}

const RADIUS: Record<DotState, number> = {
  filled: 5.5,
  open: 4.5,
  dashed: 4.5,
  void: 2.2,
  future: 3.5,
};
const ROW_HEIGHT = 34;

type Hovered = { row: DotStripRow; col: number; cell: DotStripCell };

/**
 * DotStrip — one row per series, one dot per period, so a run of hits and misses reads at a
 * glance. The dot's style carries the outcome; the row color carries identity.
 *
 * @example
 * ```tsx
 * <DotStrip
 *   ariaLabel="Weekly routines"
 *   rows={[{ id: 1, label: 'Stretch', value: '80%', color: 'var(--juice-chart-cat-3)',
 *     cells: [{ state: 'filled', label: 'Mon: done' }, null, { state: 'open', label: 'Wed: missed' }] }]}
 * />
 * ```
 */
export function DotStrip({
  rows,
  columnLabels = [],
  highlightColumn,
  cellSize = 17,
  fill = false,
  onCellClick,
  ariaLabel,
  className = '',
  ...props
}: DotStripProps) {
  const { frameProps, bind, hover, isActive } = useChartHover<Hovered>({
    getKey: (h) => `${h.row.id}:${h.col}`,
  });
  const columns = Math.max(0, ...rows.map((r) => r.cells.length));
  const minWidth = columns * cellSize;
  const dotsRef = useRef<HTMLDivElement>(null);
  const measured = useFrameWidth(dotsRef, minWidth, minWidth);
  const width = fill && columns > 0 ? measured : minWidth;
  const step = columns > 0 ? width / columns : cellSize;
  const cx = (col: number) => col * step + step / 2;

  const guides = (height: number) => (
    <>
      {highlightColumn !== undefined && (
        <rect
          className="juice-dotstrip-highlight"
          x={highlightColumn * step}
          width={step}
          height={height}
        />
      )}
      {columnLabels.map((c) => (
        <line
          key={c.column}
          className="juice-dotstrip-divider"
          x1={c.column * step}
          x2={c.column * step}
          y1={0}
          y2={height}
        />
      ))}
    </>
  );

  return (
    // biome-ignore lint/a11y/useSemanticElements: a <fieldset> would imply form controls; role="group" just names the chart around its focusable dots
    <div
      role="group"
      aria-label={ariaLabel}
      {...frameProps}
      className={[
        frameProps.className,
        'juice-dotstrip',
        onCellClick && 'juice-dotstrip--clickable',
        fill && 'juice-dotstrip--fill',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <div
        className="juice-dotstrip-grid"
        style={{
          gridTemplateColumns: `minmax(0, max-content) ${fill ? `minmax(${minWidth}px, 1fr)` : `${minWidth}px`} auto auto`,
        }}
      >
        <span />
        {/* Measured for `fill`: it's as wide as the dots column. */}
        <div ref={dotsRef} className="juice-dotstrip-columns">
          <svg width={width} height={18} aria-hidden="true" className="juice-dotstrip-header">
            {columnLabels.map((c) => (
              <text key={c.column} x={c.column * step + 3} y={12}>
                {c.label}
              </text>
            ))}
          </svg>
        </div>
        <span />
        <span />

        {rows.map((row) => (
          <div key={row.id} className="juice-dotstrip-row" style={{ display: 'contents' }}>
            <span className="juice-dotstrip-label">
              <span className="juice-dotstrip-name">{row.label}</span>
              {row.sublabel && <span className="juice-dotstrip-sublabel">{row.sublabel}</span>}
            </span>
            {/* biome-ignore lint/a11y/noSvgWithoutTitle: each dot carries its own accessible name; a <title> would add a native tooltip on top of ChartTooltip */}
            <svg width={width} height={ROW_HEIGHT} className="juice-dotstrip-dots">
              {guides(ROW_HEIGHT)}
              {row.cells
                .map((cell, col) => ({ cell, col, key: `${row.id}:${col}` }))
                .map(({ cell, col, key }) => {
                  if (!cell) return null;
                  const h: Hovered = { row, col, cell };
                  const active = isActive(h);
                  const r = RADIUS[cell.state] + (active ? 1.5 : 0);
                  const handlers = bind(h);
                  return (
                    <g
                      key={key}
                      className={`juice-dotstrip-dot juice-dotstrip-dot--${cell.state}`}
                      style={{ color: row.color }}
                    >
                      <circle cx={cx(col)} cy={ROW_HEIGHT / 2} r={r} />
                      <circle
                        className="juice-dotstrip-hit"
                        cx={cx(col)}
                        cy={ROW_HEIGHT / 2}
                        r={step / 2}
                        aria-label={cell.label}
                        {...handlers}
                        role={onCellClick ? 'button' : 'img'}
                        onClick={onCellClick ? () => onCellClick(row, col) : undefined}
                        onKeyDown={(e: KeyboardEvent<SVGCircleElement>) => {
                          handlers.onKeyDown(e);
                          if (onCellClick && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            onCellClick(row, col);
                          }
                        }}
                      />
                    </g>
                  );
                })}
            </svg>
            <span className="juice-dotstrip-value">{row.value}</span>
            <span className="juice-dotstrip-meta">{row.meta}</span>
          </div>
        ))}
      </div>
      <ChartTooltip hover={hover} render={(h) => h.cell.label} />
    </div>
  );
}
