import { describe, expect, it } from 'vitest';
import {
  fitLens,
  formatHm,
  formatLength,
  minutesAt,
  ordered,
  percentOf,
  snapToStep,
  ticksFor,
  widenTo,
} from './timeRangeScale';

const DAY = { start: 240, end: 1260 }; // 04:00–21:00

describe('timeRangeScale', () => {
  it('shows the whole day in the lens until both ends are set', () => {
    expect(fitLens({ start: null, end: null }, DAY, 60, 0.25)).toEqual(DAY);
    expect(fitLens({ start: 600, end: null }, DAY, 60, 0.25)).toEqual(DAY);
  });

  it('zooms a 5-minute range to about an hour around it', () => {
    const win = fitLens({ start: 610, end: 615 }, DAY, 60, 0.25);
    expect(win.end - win.start).toBeGreaterThanOrEqual(60);
    expect(win.end - win.start).toBeLessThanOrEqual(70);
    expect(win.start).toBeLessThan(610);
    expect(win.end).toBeGreaterThan(615);
  });

  it('pads an 8-hour range by a quarter of its length on each side', () => {
    expect(fitLens({ start: 540, end: 1020 }, DAY, 60, 0.25)).toEqual({ start: 420, end: 1140 });
  });

  it('shifts the lens to stay inside the day, and falls back to the day when too wide', () => {
    expect(fitLens({ start: 1250, end: 1260 }, DAY, 60, 0.25)).toEqual({ start: 1200, end: 1260 });
    expect(fitLens({ start: 300, end: 1200 }, DAY, 60, 0.25)).toEqual(DAY);
  });

  it('maps between pixels, minutes and percentages', () => {
    expect(minutesAt(200, 400, { start: 600, end: 660 })).toBe(630);
    expect(percentOf(615, { start: 600, end: 660 })).toBe(25);
    expect(snapToStep(612, 5, DAY)).toBe(610);
    expect(snapToStep(100, 5, DAY)).toBe(240);
  });

  it('keeps picked times in order and a step apart', () => {
    expect(ordered(700, 650, 5, DAY)).toEqual({ start: 650, end: 700 });
    expect(ordered(650, 650, 5, DAY)).toEqual({ start: 650, end: 655 });
    expect(ordered(1260, 1260, 5, DAY)).toEqual({ start: 1255, end: 1260 });
  });

  it('widens a window to a time past its edge', () => {
    expect(widenTo({ start: 600, end: 660 }, 680)).toEqual({ start: 600, end: 680 });
  });

  it('picks round tick intervals for the span', () => {
    expect(ticksFor({ start: 600, end: 660 }, 6)).toEqual([600, 615, 630, 645, 660]);
    expect(ticksFor(DAY, 6)).toEqual([240, 480, 720, 960, 1200]);
  });

  it('formats times and lengths', () => {
    expect(formatHm(545)).toBe('09:05');
    expect(formatLength(15)).toBe('15m');
    expect(formatLength(510)).toBe('8h 30m');
  });
});
