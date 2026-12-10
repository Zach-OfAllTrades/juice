import type { HTMLAttributes } from 'react';
import { ChartTooltip, useChartHover } from '../../molecules/ChartTooltip';
import { useFrameWidth } from '../../molecules/ChartTooltip/useFrameWidth';
import './Beeswarm.css';

export interface BeeswarmPoint {
  id: string | number;
  value: number;
  /** Sizes the dot (area grows with size); omit for a uniform dot */
  size?: number;
  color: string;
  /** 0–1, for de-emphasizing some dots (default 1) */
  opacity?: number;
  /** Tooltip text and accessible name */
  label: string;
}

export interface BeeswarmProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  points: BeeswarmPoint[];
  /** Value range of the axis, low end on the left */
  domain: [number, number];
  ticks?: { value: number; label: string }[];
  /** Shaded spans of the axis with a label, e.g. "Fresh" / "Stale" */
  bands?: { from: number; to: number; label: string }[];
  /** Height in px; the chart fills its container's width */
  height?: number;
  onPointFocus?: (point: BeeswarmPoint | null) => void;
  hideTooltip?: boolean;
  /** Accessible name for the whole chart */
  ariaLabel: string;
}

/** Width drawn before the frame is measured, and the narrowest it lays out for */
const DEFAULT_WIDTH = 600;
const MIN_WIDTH = 320;
const LEFT = 30;
const RIGHT = 20;
const TOP = 14;
const AXIS = 36;
const GAP = 2;

const radiusFor = (p: BeeswarmPoint) => (p.size === undefined ? 6 : 5 + Math.sqrt(p.size) * 1.15);

/**
 * Packs dots along a center line: biggest first, each moved up or down in small steps until it
 * no longer touches a placed dot, staying within `halfHeight` of the line (dot edge included).
 * Deterministic, so the layout is stable across renders. A dot with no free spot left stays on
 * the center line.
 */
export function packBeeswarm(
  points: readonly BeeswarmPoint[],
  x: (v: number) => number,
  centerY: number,
  halfHeight: number
) {
  const placed: { point: BeeswarmPoint; x: number; y: number; r: number }[] = [];
  const order = [...points].sort((a, b) => (b.size ?? 0) - (a.size ?? 0));
  for (const point of order) {
    const r = radiusFor(point);
    const px = x(point.value);
    let y = centerY;
    for (let k = 0; Math.ceil(k / 2) * 6 + r <= halfHeight; k++) {
      const candidate = centerY + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 6;
      if (placed.every((p) => Math.hypot(p.x - px, p.y - candidate) >= p.r + r + GAP)) {
        y = candidate;
        break;
      }
    }
    placed.push({ point, x: px, y, r });
  }
  return placed;
}

/**
 * Beeswarm — every item as a dot on one value axis, packed so dots don't overlap. Good for
 * "how is this spread out" when each item matters (and can be hovered), unlike a histogram.
 *
 * @example
 * ```tsx
 * <Beeswarm
 *   ariaLabel="Items by age"
 *   domain={[0, 40]}
 *   points={[{ id: 1, value: 12, size: 30, color: 'var(--juice-chart-cat-1)', label: 'Item, 12 days' }]}
 * />
 * ```
 */
export function Beeswarm({
  points,
  domain,
  ticks = [],
  bands = [],
  height = 250,
  onPointFocus,
  hideTooltip = false,
  ariaLabel,
  className = '',
  ...props
}: BeeswarmProps) {
  const { frameProps, bind, hover, isActive } = useChartHover<BeeswarmPoint>({
    getKey: (p) => p.id,
    onChange: onPointFocus,
  });
  // Drawn at the frame's real width, so dots and text keep their size as the chart fills its card.
  const WIDTH = useFrameWidth(frameProps.ref, DEFAULT_WIDTH, MIN_WIDTH);
  const [lo, hi] = domain;
  const plotBottom = height - AXIS;
  const centerY = (TOP + plotBottom) / 2;
  // Inset the scale by the biggest dot so dots at either end of the domain stay inside the
  // plot; the outermost bands stretch over that inset.
  const pad = Math.max(6, ...points.map(radiusFor)) + GAP;
  const x = (v: number) =>
    LEFT +
    pad +
    ((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo || 1)) * (WIDTH - LEFT - RIGHT - 2 * pad);
  const bandLeft = (from: number) => (from <= lo ? LEFT : x(from));
  const bandRight = (to: number) => (to >= hi ? WIDTH - RIGHT : x(to) - 4);
  const dots = packBeeswarm(points, x, centerY, (plotBottom - TOP) / 2);

  return (
    <div
      {...frameProps}
      className={[frameProps.className, 'juice-beeswarm', className].filter(Boolean).join(' ')}
      {...props}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: an <svg> can't be a <fieldset>; role="group" names the chart around its focusable marks */}
      <svg viewBox={`0 0 ${WIDTH} ${height}`} role="group" aria-label={ariaLabel}>
        {bands.map((b) => (
          <g key={b.label}>
            <rect
              className="juice-beeswarm-band"
              x={bandLeft(b.from)}
              y={TOP}
              width={Math.max(0, bandRight(b.to) - bandLeft(b.from))}
              height={plotBottom - TOP}
              rx={8}
            />
            <text className="juice-beeswarm-axis" x={bandLeft(b.from) + 10} y={TOP + 18}>
              {b.label}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <text
            key={t.value}
            className="juice-beeswarm-axis"
            x={x(t.value)}
            y={height - 14}
            textAnchor="middle"
          >
            {t.label}
          </text>
        ))}
        {dots.map(({ point, x: cx, y, r }) => (
          <circle
            key={point.id}
            className={['juice-beeswarm-dot', isActive(point) && 'juice-beeswarm-dot--active']
              .filter(Boolean)
              .join(' ')}
            cx={cx}
            cy={y}
            r={r}
            style={{ fill: point.color, fillOpacity: point.opacity ?? 1 }}
            aria-label={point.label}
            {...bind(point)}
          />
        ))}
      </svg>
      {!hideTooltip && <ChartTooltip hover={hover} render={(p) => p.label} />}
    </div>
  );
}
