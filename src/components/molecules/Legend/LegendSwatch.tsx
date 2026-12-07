import { type SVGAttributes, useId } from 'react';

/** How a chart mark is drawn. Shared by legends and the charts they describe. */
export type ChartMarkVariant =
  | 'solid'
  | 'faint'
  | 'outline'
  | 'hatched'
  | 'void'
  | 'dashed'
  | 'line'
  | 'dot';

/** A symbol drawn on top of a mark. */
export type ChartMarkSymbol = 'check' | 'strike';

export interface LegendSwatchProps extends Omit<SVGAttributes<SVGSVGElement>, 'color'> {
  /** One color, or several to show the mark comes in each of them (drawn as stripes) */
  color?: string | string[];
  variant?: ChartMarkVariant;
  mark?: ChartMarkSymbol;
}

const W = 20;
const H = 12;

/**
 * LegendSwatch — a small picture of one chart mark style, for legends and keys.
 *
 * @example
 * ```tsx
 * <LegendSwatch color={['#3987e5', '#d95926']} variant="solid" mark="check" />
 * ```
 */
export function LegendSwatch({
  color = 'var(--juice-color-text-subtle)',
  variant = 'solid',
  mark,
  className = '',
  ...props
}: LegendSwatchProps) {
  // Colors go through `style` so CSS variables (the chart tokens) always resolve; support
  // for var() in SVG presentation attributes isn't something to rely on across engines.
  // useId output can contain characters that break url(#…) references.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const colors = Array.isArray(color) ? color : [color];
  const stripe = W / colors.length;
  // Stripes are positional, so their ids double as React keys.
  const stripes = colors.map((c, i) => ({ c, i, ref: `${uid}-${i}` }));

  const shape = (c: string, ref: string) => {
    switch (variant) {
      case 'faint':
        return <rect width={W} height={H} rx={3} style={{ fill: c }} fillOpacity={0.3} />;
      case 'outline':
        return (
          <rect
            x={0.75}
            y={0.75}
            width={W - 1.5}
            height={H - 1.5}
            rx={3}
            fill="none"
            style={{ stroke: c }}
            strokeWidth={1.5}
          />
        );
      case 'hatched':
        return (
          <>
            <rect width={W} height={H} rx={3} fill={`url(#${ref}-hatch)`} />
            <rect
              x={0.75}
              y={0.75}
              width={W - 1.5}
              height={H - 1.5}
              rx={3}
              fill="none"
              style={{ stroke: c }}
              strokeOpacity={0.6}
              strokeWidth={1.5}
            />
          </>
        );
      case 'void':
        return <rect width={W} height={H} rx={3} style={{ fill: 'var(--juice-chart-void)' }} />;
      case 'dashed':
        return (
          <line
            x1={1}
            y1={H / 2}
            x2={W - 1}
            y2={H / 2}
            style={{ stroke: c }}
            strokeWidth={2}
            strokeDasharray="3 2"
          />
        );
      case 'line':
        return (
          <line
            x1={1}
            y1={H / 2}
            x2={W - 1}
            y2={H / 2}
            style={{ stroke: c }}
            strokeWidth={2}
            strokeLinecap="round"
          />
        );
      case 'dot':
        return <circle cx={W / 2} cy={H / 2} r={4} style={{ fill: c }} />;
      default:
        return <rect width={W} height={H} rx={3} style={{ fill: c }} />;
    }
  };

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
      className={['juice-legend-swatch', className].filter(Boolean).join(' ')}
      {...props}
    >
      {stripes.map(({ c, i, ref }) => (
        <g key={ref} clipPath={colors.length > 1 ? `url(#${ref}-clip)` : undefined}>
          <defs>
            <clipPath id={`${ref}-clip`}>
              <rect x={i * stripe} width={stripe} height={H} />
            </clipPath>
            {variant === 'hatched' && (
              <pattern
                id={`${ref}-hatch`}
                width={4}
                height={4}
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width={1.4} height={4} style={{ fill: c }} />
              </pattern>
            )}
          </defs>
          {shape(c, ref)}
        </g>
      ))}
      {mark === 'check' && (
        <polyline
          points="6.5,6.2 9,8.6 13.5,3.6"
          fill="none"
          style={{ stroke: 'var(--juice-color-surface)' }}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {mark === 'strike' && (
        <line
          x1={2}
          y1={H / 2}
          x2={W - 2}
          y2={H / 2}
          style={{ stroke: 'var(--juice-color-text-subtle)' }}
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}
