/** A start and end in minutes since midnight; either may be unset. */
export interface TimeRange {
  start: number | null;
  end: number | null;
}

/** A span of minutes since midnight, e.g. the day strip's bounds or the lens's window. */
export interface Span {
  start: number;
  end: number;
}

/** Rounds to the nearest `step` and keeps it inside `bounds`. */
export function snapToStep(minutes: number, step: number, bounds: Span): number {
  const snapped = Math.round(minutes / step) * step;
  return Math.min(bounds.end, Math.max(bounds.start, snapped));
}

/** The minutes at a horizontal offset `x` of a track `width` px wide showing `win`. */
export function minutesAt(x: number, width: number, win: Span): number {
  if (width <= 0) return win.start;
  return win.start + (x / width) * (win.end - win.start);
}

/** Where `minutes` falls on a track showing `win`, as a percentage (may be outside 0–100). */
export function percentOf(minutes: number, win: Span): number {
  return ((minutes - win.start) / (win.end - win.start)) * 100;
}

/**
 * The lens window for a range: the range plus `padding` of its length on each side, at
 * least `minLens` wide, shifted to stay inside `bounds`, and rounded outward to 5 minutes.
 * Until both ends are set it's the whole of `bounds`, the same as the day strip.
 */
export function fitLens(value: TimeRange, bounds: Span, minLens: number, padding: number): Span {
  if (value.start === null || value.end === null) return bounds;
  const length = value.end - value.start;
  const pad = Math.max(length * padding, (minLens - length) / 2);
  let start = value.start - pad;
  let end = value.end + pad;
  if (end - start >= bounds.end - bounds.start) return bounds;
  if (start < bounds.start) {
    end += bounds.start - start;
    start = bounds.start;
  }
  if (end > bounds.end) {
    start -= end - bounds.end;
    end = bounds.end;
  }
  return {
    start: Math.max(bounds.start, Math.floor(start / 5) * 5),
    end: Math.min(bounds.end, Math.ceil(end / 5) * 5),
  };
}

/** The smallest window covering both `win` and `minutes`, for a handle dragged past an edge. */
export function widenTo(win: Span, minutes: number): Span {
  return { start: Math.min(win.start, minutes), end: Math.max(win.end, minutes) };
}

const TICK_INTERVALS = [5, 10, 15, 30, 60, 120, 180, 240, 360];

/** Evenly spaced round times inside `win`, at most about `maxTicks` of them. */
export function ticksFor(win: Span, maxTicks: number): number[] {
  const span = win.end - win.start;
  const interval =
    TICK_INTERVALS.find((i) => span / i + 1 <= maxTicks) ??
    TICK_INTERVALS[TICK_INTERVALS.length - 1];
  const ticks = [];
  for (let t = Math.ceil(win.start / interval) * interval; t <= win.end; t += interval)
    ticks.push(t);
  return ticks;
}

/**
 * Puts two picked times in order and at least one `step` apart, inside `bounds`. Used while
 * dragging, so pulling the end handle back past the start swaps them instead of jamming.
 */
export function ordered(a: number, b: number, step: number, bounds: Span): Span {
  let start = Math.min(a, b);
  let end = Math.max(a, b);
  if (end - start < step) {
    end = start + step;
    if (end > bounds.end) {
      end = bounds.end;
      start = end - step;
    }
  }
  return { start, end };
}

/** "09:05" */
export function formatHm(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** "45m", "1h", "1h 30m" */
export function formatLength(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
