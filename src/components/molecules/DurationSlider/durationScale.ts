/** A snap tier: values up to `upTo` minutes snap to multiples of `step`. */
export interface DurationStep {
  upTo: number;
  step: number;
}

export type DurationScale = 'eased' | 'linear';

export const DEFAULT_STEPS: DurationStep[] = [
  { upTo: 60, step: 5 },
  { upTo: 240, step: 15 },
  { upTo: 720, step: 30 },
];

/** Where the first hour ends on an eased track, as a share of its length. */
const FIRST_HOUR_SHARE = 0.4;

/**
 * The curvature `k` of the eased scale `m = max · (e^(k·p) − 1) / (e^k − 1)` that puts
 * 60 minutes at `FIRST_HOUR_SHARE` of the track. Found by bisection, since it depends on max.
 * Returns 0 (linear) when the first hour already gets that much room linearly.
 */
function curvature(max: number): number {
  if (max <= 60 / FIRST_HOUR_SHARE) return 0;
  const target = 60 / max;
  const at = (k: number) => Math.expm1(k * FIRST_HOUR_SHARE) / Math.expm1(k);
  let lo = 1e-6;
  let hi = 50;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (at(mid) > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Track position (0–1) → minutes, unsnapped. */
export function positionToMinutes(position: number, max: number, scale: DurationScale): number {
  const p = Math.min(1, Math.max(0, position));
  const k = scale === 'eased' ? curvature(max) : 0;
  return k === 0 ? p * max : (max * Math.expm1(k * p)) / Math.expm1(k);
}

/** Minutes → track position (0–1). The inverse of `positionToMinutes`. */
export function minutesToPosition(minutes: number, max: number, scale: DurationScale): number {
  const m = Math.min(max, Math.max(0, minutes));
  const k = scale === 'eased' ? curvature(max) : 0;
  return k === 0 ? m / max : Math.log1p((m / max) * Math.expm1(k)) / k;
}

/** The step for a value: the first tier it fits under, else the last tier's. */
export function stepAt(minutes: number, steps: DurationStep[]): number {
  return (steps.find((s) => minutes <= s.upTo) ?? steps[steps.length - 1]).step;
}

/** Rounds to the nearest multiple of the value's tier step, within 0–max. */
export function snapMinutes(minutes: number, max: number, steps: DurationStep[]): number {
  const step = stepAt(minutes, steps);
  return Math.min(max, Math.max(0, Math.round(minutes / step) * step));
}

/** One keyboard step up or down from a value, landing on the tier grid. */
export function stepMinutes(
  minutes: number,
  direction: 1 | -1,
  max: number,
  steps: DurationStep[]
): number {
  // At a tier boundary, the step is the tier you're moving into: coarser going
  // up, finer going down.
  const step = stepAt(minutes + direction, steps);
  const next =
    direction === 1
      ? Math.floor(minutes / step) * step + step
      : Math.ceil(minutes / step) * step - step;
  return Math.min(max, Math.max(0, next));
}

/** "0m", "45m", "1h", "1h 30m" */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** "1 hour 30 minutes", for aria-valuetext */
export function speakMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const parts = [];
  if (h) parts.push(`${h} ${h === 1 ? 'hour' : 'hours'}`);
  if (m || !h) parts.push(`${m} ${m === 1 ? 'minute' : 'minutes'}`);
  return parts.join(' ');
}
