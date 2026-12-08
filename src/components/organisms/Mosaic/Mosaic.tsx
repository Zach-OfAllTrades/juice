import type { HTMLAttributes } from 'react';
import { ChartTooltip, useChartHover } from '../../molecules/ChartTooltip';
import './Mosaic.css';

export interface MosaicTile {
  id: string | number;
  label: string;
  value: number;
  /** De-emphasized, e.g. the "none of the above" remainder of a group */
  muted?: boolean;
}

export interface MosaicGroup {
  id: string | number;
  label: string;
  color: string;
  tiles: MosaicTile[];
}

export interface MosaicProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Columns, each as wide as its share of the total; tiles stack by their share within it */
  groups: MosaicGroup[];
  formatValue?: (value: number) => string;
  onTileFocus?: (tile: { group: MosaicGroup; tile: MosaicTile } | null) => void;
  hideTooltip?: boolean;
  /** Accessible name for the whole chart */
  ariaLabel: string;
}

const W = 600;
const H = 262;
const TOP = 22;
const GAP = 4;
/** Opacity steps that tell neighbouring tiles of one group apart */
const SHADES = [1, 0.78, 0.6];

type Hovered = { group: MosaicGroup; tile: MosaicTile };

/**
 * Mosaic — a two-level part-of-whole chart (Marimekko). Column width is a group's share of the
 * total; tile height is an item's share within its group. Groups sort by size, tiles by size
 * with muted tiles last.
 *
 * @example
 * ```tsx
 * <Mosaic
 *   ariaLabel="Time by category and tag"
 *   groups={[{ id: 'work', label: 'Work', color: 'var(--juice-chart-cat-1)',
 *     tiles: [{ id: 'mtg', label: 'meetings', value: 300 }, { id: 'none', label: 'untagged', value: 120, muted: true }] }]}
 * />
 * ```
 */
export function Mosaic({
  groups,
  formatValue = (v) => String(v),
  onTileFocus,
  hideTooltip = false,
  ariaLabel,
  className = '',
  ...props
}: MosaicProps) {
  const { frameProps, bind, hover, isActive } = useChartHover<Hovered>({
    getKey: (h) => `${h.group.id}:${h.tile.id}`,
    onChange: onTileFocus,
  });
  const sum = (tiles: MosaicTile[]) => tiles.reduce((a, t) => a + t.value, 0);
  const cols = groups
    .map((g) => ({ g, total: sum(g.tiles) }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
  const grand = cols.reduce((a, c) => a + c.total, 0);
  const width = W - Math.max(0, cols.length - 1) * GAP;

  let cx = 0;
  const layout = cols.map(({ g, total }) => {
    const w = (total / grand) * width;
    const tiles = [...g.tiles]
      .filter((t) => t.value > 0)
      .sort((a, b) => Number(!!a.muted) - Number(!!b.muted) || b.value - a.value);
    const avail = H - TOP - Math.max(0, tiles.length - 1) * GAP;
    let cy = TOP;
    const placed = tiles.map((t, k) => {
      const h = (t.value / total) * avail;
      const tile = { t, k, x: cx, y: cy, w, h, share: t.value / total };
      cy += h + GAP;
      return tile;
    });
    const col = { g, x: cx, w, total, placed };
    cx += w + GAP;
    return col;
  });

  return (
    <div
      {...frameProps}
      className={[frameProps.className, 'juice-mosaic', className].filter(Boolean).join(' ')}
      {...props}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: an <svg> can't be a <fieldset>; role="group" names the chart around its focusable tiles */}
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={ariaLabel}>
        {layout.map((c) => (
          <g key={c.g.id} style={{ color: c.g.color }}>
            <text className="juice-mosaic-group" x={c.x} y={12}>
              {c.w > 44 ? c.g.label : c.g.label.slice(0, 4)}
            </text>
            {c.placed.map(({ t, k, x, y, w, h, share }) => {
              const h2: Hovered = { group: c.g, tile: t };
              return (
                <g key={t.id}>
                  <rect
                    className={[
                      'juice-mosaic-tile',
                      t.muted && 'juice-mosaic-tile--muted',
                      isActive(h2) && 'juice-mosaic-tile--active',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={4}
                    style={{ fillOpacity: t.muted ? undefined : SHADES[k % SHADES.length] }}
                    aria-label={`${c.g.label} › ${t.label}: ${formatValue(t.value)} (${Math.round(share * 100)}% of ${c.g.label})`}
                    {...bind(h2)}
                  />
                  {w >= 52 && h >= 22 && (
                    <text
                      className={['juice-mosaic-label', t.muted && 'juice-mosaic-label--muted']
                        .filter(Boolean)
                        .join(' ')}
                      x={x + 7}
                      y={y + 15}
                    >
                      {t.label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      {!hideTooltip && (
        <ChartTooltip
          hover={hover}
          render={({ group, tile }) => {
            const total = sum(group.tiles);
            return (
              <>
                <strong>
                  {group.label} › {tile.label}
                </strong>
                <div>
                  {formatValue(tile.value)} · {Math.round((tile.value / (total || 1)) * 100)}% of{' '}
                  {group.label}
                </div>
              </>
            );
          }}
        />
      )}
    </div>
  );
}
