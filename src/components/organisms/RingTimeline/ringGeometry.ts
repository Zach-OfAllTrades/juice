/**
 * Pure geometry for RingTimeline: maps a value range onto an arc of a circle
 * and builds SVG path strings. All angles are in degrees, clockwise from
 * 12 o'clock; the ring is centered in a fixed SIZE×SIZE viewBox.
 */

export const SIZE = 520;
export const CENTER = SIZE / 2;

/** Radii, in viewBox units */
export const R = {
  trackInner: 150,
  bandInner: 168,
  bandOuter: 212,
  tickInner: 216,
  tickOuter: 222,
  progress: 232,
  badge: 232,
  label: 252,
  handInner: 96,
  handOuter: 238,
} as const;

export const LANE_GAP = 2;

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();

export interface RingScale {
  /** Angle for a value, clamped to the range */
  angle: (value: number) => number;
  /** Angle where the arc starts (the range's low end) */
  start: number;
  /** Angle where the arc ends (the range's high end) */
  end: number;
}

/** A scale that spreads `range` over `sweep` degrees, centered on 12 o'clock. */
export function ringScale([lo, hi]: readonly [number, number], sweep: number): RingScale {
  const start = -sweep / 2;
  const span = hi - lo || 1;
  return {
    start,
    end: start + sweep,
    angle: (v) => start + ((Math.min(Math.max(v, lo), hi) - lo) / span) * sweep,
  };
}

/** Point at radius `r` and angle `a` (degrees clockwise from 12 o'clock). */
export function point(r: number, a: number): [number, number] {
  const t = ((a - 90) * Math.PI) / 180;
  return [CENTER + r * Math.cos(t), CENTER + r * Math.sin(t)];
}

/** Closed annular sector between radii r0 < r1, from angle a0 to a1. */
export function sectorPath(r0: number, r1: number, a0: number, a1: number): string {
  const big = a1 - a0 > 180 ? 1 : 0;
  const [x0, y0] = point(r1, a0);
  const [x1, y1] = point(r1, a1);
  const [x2, y2] = point(r0, a1);
  const [x3, y3] = point(r0, a0);
  return (
    `M${fmt(x0)} ${fmt(y0)} A${r1} ${r1} 0 ${big} 1 ${fmt(x1)} ${fmt(y1)} ` +
    `L${fmt(x2)} ${fmt(y2)} A${r0} ${r0} 0 ${big} 0 ${fmt(x3)} ${fmt(y3)} Z`
  );
}

/** Open arc at radius r from a0 to a1; empty when the arc is too short to draw. */
export function arcPath(r: number, a0: number, a1: number): string {
  if (a1 - a0 < 0.5) return '';
  const big = a1 - a0 > 180 ? 1 : 0;
  const [x0, y0] = point(r, a0);
  const [x1, y1] = point(r, a1);
  return `M${fmt(x0)} ${fmt(y0)} A${r} ${r} 0 ${big} 1 ${fmt(x1)} ${fmt(y1)}`;
}

/** Check mark centered on a point, sized for a ring block. */
export function checkPath([x, y]: [number, number]): string {
  return `M${fmt(x - 3.5)} ${fmt(y)} L${fmt(x - 1)} ${fmt(y + 2.5)} L${fmt(x + 3.5)} ${fmt(y - 2.5)}`;
}

/** Inner/outer radius of lane `lane` when the band is split into `lanes` lanes (lane 0 outermost). */
export function laneRadii(lane: number, lanes: number): { inner: number; outer: number } {
  const width = (R.bandOuter - R.bandInner - (lanes - 1) * LANE_GAP) / lanes;
  const outer = R.bandOuter - lane * (width + LANE_GAP);
  return { inner: outer - width, outer };
}

export interface Cluster<T> {
  items: T[];
  start: number;
  end: number;
}

/** Groups items into clusters of transitively overlapping ranges (end exclusive). */
export function clusters<T extends { start: number; end: number }>(
  items: readonly T[]
): Cluster<T>[] {
  const sorted = [...items].sort((a, b) => a.start - b.start || a.end - b.end);
  const out: Cluster<T>[] = [];
  for (const item of sorted) {
    const last = out[out.length - 1];
    if (last && item.start < last.end) {
      last.items.push(item);
      last.end = Math.max(last.end, item.end);
    } else {
      out.push({ items: [item], start: item.start, end: item.end });
    }
  }
  return out;
}
