import { type KeyboardEvent, type ReactNode, useEffect, useId, useMemo, useRef } from 'react';
import { computeOverlapLayout } from '../../../utils/overlapLayout';
import { ChartTooltip, useChartHover } from '../../molecules/ChartTooltip';
import type { ChartMarkSymbol } from '../../molecules/Legend';
import {
  CENTER,
  R,
  SIZE,
  arcPath,
  checkPath,
  clusters,
  laneRadii,
  point,
  ringScale,
  sectorPath,
} from './ringGeometry';
import './RingTimeline.css';

type Key = string | number;

/** Mark styles a ring block can take (a subset of the legend's ChartMarkVariant) */
export type RingItemVariant = 'solid' | 'faint' | 'outline' | 'hatched' | 'void';

export interface RingItem<K extends Key = Key> {
  id: K;
  start: number;
  /** Exclusive */
  end: number;
  color: string;
  variant?: RingItemVariant;
  mark?: ChartMarkSymbol;
  /** Lifted with a bright outline, e.g. the item happening now */
  emphasis?: boolean;
  /** Accessible name */
  label: string;
}

export interface RingTrackItem<K extends Key = Key> {
  id: K;
  start: number;
  end: number;
  color: string;
  faint?: boolean;
  label: string;
}

export interface RingTick {
  at: number;
  label?: string;
}

/** What the reader is pointing at or has focused */
export type RingFocus<K extends Key = Key> =
  | { kind: 'item'; id: K }
  | { kind: 'track'; id: K }
  | { kind: 'overflow'; ids: K[]; start: number; end: number };

export interface RingTimelineProps<K extends Key = Key> {
  items: RingItem<K>[];
  /** Secondary items on a dashed inner track (background activity that runs alongside) */
  track?: RingTrackItem<K>[];
  /** Values mapped onto the ring, low end first */
  range: [number, number];
  /** Degrees of the circle the range covers, centered on 12 o'clock (default 300) */
  sweep?: number;
  /** Position of the hand; omit for no hand */
  now?: number;
  /** Most overlapping items drawn side by side; the rest collect in a +N badge (default 3) */
  maxLanes?: number;
  ticks?: RingTick[];
  /** Text in the gap at the bottom of the ring, for the part of the range that isn't drawn */
  gapLabel?: ReactNode;
  /** Items to lift as if focused, driven from outside the ring */
  highlightedIds?: K[];
  /** Called when the pointed-at or focused block, track item or badge changes */
  onFocusChange?: (focus: RingFocus<K> | null) => void;
  /** Makes blocks buttons (click, Enter or Space) */
  onItemClick?: (id: K) => void;
  /** Optional tooltip for the focused element */
  renderTooltip?: (focus: RingFocus<K>) => ReactNode;
  /** Content in the middle of the ring */
  center?: ReactNode;
  /** Change this to cross-fade the center content */
  centerKey?: Key;
  /** Accessible name for the whole chart */
  ariaLabel: string;
  className?: string;
}

const LIFT_EMPHASIS = 1.055;
const LIFT_FOCUS = 1.03;
/** Degrees trimmed off each end of a block so neighbours don't touch */
const BLOCK_INSET = 0.35;

const focusKey = <K extends Key>(f: RingFocus<K>) =>
  f.kind === 'overflow' ? `overflow:${f.ids.join(',')}` : `${f.kind}:${f.id}`;

/**
 * RingTimeline — a radial timeline: blocks on a ring where arc length is time, with a hand for
 * "now". Overlapping blocks share the ring as parallel lanes up to `maxLanes`; beyond that a
 * `+N` badge stands in for the rest. The center holds whatever the app puts there.
 *
 * Knows nothing about what the items are: the app maps its own data onto colors, variants and
 * marks, and reacts to `onFocusChange`.
 *
 * @example
 * ```tsx
 * <RingTimeline
 *   ariaLabel="Today from 6am to 10pm"
 *   range={[360, 1320]}
 *   now={890}
 *   ticks={[{ at: 360, label: '6a' }, { at: 720, label: '12p' }]}
 *   items={[{ id: 1, start: 540, end: 600, color: 'var(--juice-chart-cat-1)', label: 'Standup' }]}
 *   center={<strong>Standup</strong>}
 * />
 * ```
 */
export function RingTimeline<K extends Key = Key>({
  items,
  track = [],
  range,
  sweep = 300,
  now,
  maxLanes = 3,
  ticks = [],
  gapLabel,
  highlightedIds = [],
  onFocusChange,
  onItemClick,
  renderTooltip,
  center,
  centerKey,
  ariaLabel,
  className = '',
}: RingTimelineProps<K>) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { frameProps, bind, hover, isActive } = useChartHover<RingFocus<K>>({ getKey: focusKey });
  const scale = ringScale(range, sweep);

  const layout = useMemo(() => computeOverlapLayout(items), [items]);
  const badges = useMemo(
    () =>
      clusters(items)
        .map((c) => ({
          ...c,
          hidden: c.items.filter((i) => (layout.get(i.id)?.columnIndex ?? 0) >= maxLanes).length,
        }))
        .filter((c) => c.hidden > 0),
    [items, layout, maxLanes]
  );

  // Report focus changes once per change, not on every pointer move.
  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    const key = hover.item ? focusKey(hover.item) : null;
    if (key === lastKey.current) return;
    lastKey.current = key;
    onFocusChange?.(hover.item);
  }, [hover.item, onFocusChange]);

  const activateOnKey = (id: K, e: KeyboardEvent<Element>) => {
    if (onItemClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onItemClick(id);
    }
  };

  const highlighted = new Set<K>(highlightedIds);

  const blocks = items.flatMap((item) => {
    const slot = layout.get(item.id) ?? { columnIndex: 0, columnCount: 1 };
    if (slot.columnIndex >= maxLanes) return [];
    const lanes = Math.min(slot.columnCount, maxLanes);
    const { inner, outer } = laneRadii(slot.columnIndex, lanes);
    const a0 = scale.angle(item.start) + BLOCK_INSET;
    const a1 = scale.angle(item.end) - BLOCK_INSET;
    if (a1 <= a0) return [];

    const focus: RingFocus<K> = { kind: 'item', id: item.id };
    const focused = isActive(focus) || highlighted.has(item.id);
    const variant = item.variant ?? 'solid';
    const mid = (inner + outer) / 2;
    const midAngle = (a0 + a1) / 2;
    // Only the outer lane lifts: scaling an inner lane outward would cover its neighbours.
    const lift =
      slot.columnIndex === 0 ? (item.emphasis ? LIFT_EMPHASIS : focused ? LIFT_FOCUS : 1) : 1;
    const roomForCheck = ((a1 - a0) * Math.PI * mid) / 180 >= 16 && outer - inner >= 12;
    const d = sectorPath(inner, outer, a0, a1);
    const ring = item.emphasis || focused;
    const keyHandlers = bind(focus);

    return [
      <g
        key={item.id}
        className={[
          'juice-ring-block',
          `juice-ring-block--${variant}`,
          ring && 'juice-ring-block--ringed',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ transform: `scale(${lift})`, color: item.color }}
      >
        <path
          className="juice-ring-fill"
          d={d}
          role={onItemClick ? 'button' : 'img'}
          aria-label={item.label}
          onClick={onItemClick ? () => onItemClick(item.id) : undefined}
          {...keyHandlers}
          onKeyDown={(e) => {
            keyHandlers.onKeyDown(e);
            activateOnKey(item.id, e);
          }}
        />
        {variant === 'hatched' && (
          <path className="juice-ring-hatch" d={d} style={{ fill: `url(#${uid}-hatch)` }} />
        )}
        <path className="juice-ring-outline" d={d} />
        {item.mark === 'strike' && (
          <path className="juice-ring-strike" d={arcPath(mid, a0 + 0.8, a1 - 0.8)} />
        )}
        {item.mark === 'check' && roomForCheck && (
          <path className="juice-ring-check" d={checkPath(point(mid, midAngle))} />
        )}
      </g>,
    ];
  });

  const nowAngle = now === undefined ? null : scale.angle(now);

  return (
    <div
      {...frameProps}
      className={[frameProps.className, 'juice-ring', className].filter(Boolean).join(' ')}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: an <svg> can't be a <fieldset>; role="group" names the chart around its focusable marks */}
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label={ariaLabel}>
        <defs>
          <pattern
            id={`${uid}-hatch`}
            width={6}
            height={6}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width={1.6} height={6} className="juice-ring-hatch-line" />
          </pattern>
        </defs>

        {ticks.map((t) => {
          const a = scale.angle(t.at);
          const [x1, y1] = point(R.tickInner, a);
          const [x2, y2] = point(R.tickOuter, a);
          const [lx, ly] = point(R.label, a);
          return (
            <g key={t.at}>
              <line className="juice-ring-tick" x1={x1} y1={y1} x2={x2} y2={y2} />
              {t.label && (
                <text className="juice-ring-tick-label" x={lx} y={ly}>
                  {t.label}
                </text>
              )}
            </g>
          );
        })}

        {nowAngle !== null && (
          <>
            <path className="juice-ring-elapsed" d={arcPath(R.progress, scale.start, nowAngle)} />
            <path className="juice-ring-remaining" d={arcPath(R.progress, nowAngle, scale.end)} />
          </>
        )}

        {blocks}

        {track.map((t) => {
          const focus: RingFocus<K> = { kind: 'track', id: t.id };
          return (
            // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: focusable only so keyboard users can inspect it (focus shows the same detail as hover); role="img" carries its accessible name
            <path
              key={t.id}
              className={[
                'juice-ring-track',
                t.faint && 'juice-ring-track--faint',
                (isActive(focus) || highlighted.has(t.id)) && 'juice-ring-track--focused',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ stroke: t.color }}
              d={arcPath(R.trackInner, scale.angle(t.start) + 0.6, scale.angle(t.end) - 0.6)}
              role="img"
              aria-label={t.label}
              {...bind(focus)}
            />
          );
        })}

        {badges.map((c) => {
          const ids = c.items.map((i) => i.id);
          const focus: RingFocus<K> = { kind: 'overflow', ids, start: c.start, end: c.end };
          const [x, y] = point(R.badge, scale.angle((c.start + c.end) / 2));
          return (
            // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: focusable only so keyboard users can inspect it (focus shows the same detail as hover); role="img" carries its accessible name
            <g
              key={focusKey(focus)}
              className={['juice-ring-badge', isActive(focus) && 'juice-ring-badge--focused']
                .filter(Boolean)
                .join(' ')}
              role="img"
              aria-label={`${c.hidden} more overlapping, ${c.items.length} in total`}
              {...bind(focus)}
            >
              <circle cx={x} cy={y} r={12} />
              <text x={x} y={y}>
                +{c.hidden}
              </text>
            </g>
          );
        })}

        {gapLabel && (
          <text className="juice-ring-gap-label" x={CENTER} y={CENTER + 210}>
            {gapLabel}
          </text>
        )}

        {nowAngle !== null && (
          <g className="juice-ring-hand" style={{ transform: `rotate(${nowAngle}deg)` }}>
            <line x1={CENTER} y1={CENTER - R.handInner} x2={CENTER} y2={CENTER - R.handOuter} />
            <circle cx={CENTER} cy={CENTER - R.handOuter} r={5} />
          </g>
        )}
      </svg>

      {center !== undefined && (
        <div className="juice-ring-center">
          <div key={centerKey} className="juice-ring-center-inner">
            {center}
          </div>
        </div>
      )}

      {renderTooltip && <ChartTooltip hover={hover} render={(f) => renderTooltip(f)} />}
    </div>
  );
}
