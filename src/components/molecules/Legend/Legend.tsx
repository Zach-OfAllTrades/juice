import { type HTMLAttributes, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { type ChartMarkSymbol, type ChartMarkVariant, LegendSwatch } from './LegendSwatch';
import './Legend.css';

export interface LegendEntry {
  /** Stable key; defaults to the label when it's a string */
  id?: string;
  label: ReactNode;
  color?: string | string[];
  variant?: ChartMarkVariant;
  mark?: ChartMarkSymbol;
  /** Secondary text under (stacked) or after (inline) the label */
  hint?: ReactNode;
}

export interface LegendProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  entries: LegendEntry[];
  /** `inline` wraps entries in a row; `stacked` lists one per line with room for hints */
  layout?: 'inline' | 'stacked';
  /** Heading for the legend; required for `collapsible`, where it labels the toggle */
  title?: ReactNode;
  /** Let the reader hide the legend behind its title */
  collapsible?: boolean;
  /** Controlled open state (collapsible only) */
  open?: boolean;
  /** Initial open state when uncontrolled (default: true) */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Extra content after the entries, e.g. how to read or interact with the chart */
  children?: ReactNode;
}

/**
 * Legend — names each color and mark style in a chart.
 *
 * Entries show the actual mark style (solid, faint, outline, hatched, void, line, dot) in the
 * actual colors, so the key reads like the chart. Collapsible legends animate open and closed.
 *
 * @example
 * ```tsx
 * <Legend
 *   title="Key"
 *   collapsible
 *   layout="stacked"
 *   entries={[
 *     { label: 'Done', color: ['#3987e5', '#d95926'], mark: 'check' },
 *     { label: 'Planned', color: '#3987e5', variant: 'faint' },
 *   ]}
 * />
 * ```
 */
export function Legend({
  entries,
  layout = 'inline',
  title,
  collapsible = false,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  children,
  className = '',
  ...props
}: LegendProps) {
  const bodyId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);
  const [openState, setOpenState] = useState(defaultOpen);
  const open = !collapsible || (openProp ?? openState);

  // Keep hidden entries out of the tab order and accessibility tree. Set as a DOM property
  // because React 18 and 19 disagree on how the `inert` attribute is passed.
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.inert = !open;
  }, [open]);

  const toggle = () => {
    if (openProp === undefined) setOpenState(!open);
    onOpenChange?.(!open);
  };

  const list = (
    <ul className={['juice-legend-list', `juice-legend-list--${layout}`].join(' ')}>
      {entries.map((e, i) => (
        <li
          key={e.id ?? (typeof e.label === 'string' ? e.label : i)}
          className="juice-legend-entry"
        >
          <LegendSwatch color={e.color} variant={e.variant} mark={e.mark} />
          <span className="juice-legend-text">
            <span className="juice-legend-label">{e.label}</span>
            {e.hint && <span className="juice-legend-hint">{e.hint}</span>}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div
      className={[
        'juice-legend',
        collapsible && 'juice-legend--collapsible',
        collapsible && open && 'juice-legend--open',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {collapsible ? (
        <button
          type="button"
          className="juice-legend-toggle"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={toggle}
        >
          <span>{title}</span>
          <svg
            className="juice-legend-chevron"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      ) : (
        title && <div className="juice-legend-title">{title}</div>
      )}
      <div id={bodyId} ref={bodyRef} className="juice-legend-body">
        <div className="juice-legend-inner">
          {list}
          {children && <div className="juice-legend-footer">{children}</div>}
        </div>
      </div>
    </div>
  );
}
