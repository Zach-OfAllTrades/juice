import { describe, expect, it } from 'vitest';
import { CENTER, R, arcPath, clusters, laneRadii, point, ringScale } from './ringGeometry';

describe('ringScale', () => {
  const scale = ringScale([360, 1320], 300);

  it('centers the sweep on 12 o’clock', () => {
    expect(scale.start).toBe(-150);
    expect(scale.end).toBe(150);
    expect(scale.angle(840)).toBe(0);
  });

  it('clamps values outside the range', () => {
    expect(scale.angle(0)).toBe(-150);
    expect(scale.angle(2000)).toBe(150);
  });
});

describe('point', () => {
  it('puts 0° straight up and 90° to the right', () => {
    const [x0, y0] = point(100, 0);
    expect(x0).toBeCloseTo(CENTER);
    expect(y0).toBeCloseTo(CENTER - 100);
    const [x1, y1] = point(100, 90);
    expect(x1).toBeCloseTo(CENTER + 100);
    expect(y1).toBeCloseTo(CENTER);
  });
});

describe('arcPath', () => {
  it('is empty for arcs too short to draw', () => {
    expect(arcPath(100, 10, 10.2)).toBe('');
  });

  it('sets the large-arc flag past 180°', () => {
    expect(arcPath(100, 0, 90)).toContain(' 0 0 1 ');
    expect(arcPath(100, 0, 200)).toContain(' 0 1 1 ');
  });
});

describe('laneRadii', () => {
  it('fills the band with one lane', () => {
    expect(laneRadii(0, 1)).toEqual({ inner: R.bandInner, outer: R.bandOuter });
  });

  it('splits the band into equal lanes with gaps, lane 0 outermost', () => {
    const a = laneRadii(0, 2);
    const b = laneRadii(1, 2);
    expect(a.outer).toBe(R.bandOuter);
    expect(b.inner).toBeCloseTo(R.bandInner);
    expect(a.outer - a.inner).toBeCloseTo(b.outer - b.inner);
    expect(a.inner - b.outer).toBeCloseTo(2);
  });
});

describe('clusters', () => {
  it('groups transitively overlapping ranges and keeps back-to-back ones apart', () => {
    const out = clusters([
      { start: 0, end: 10 },
      { start: 5, end: 20 },
      { start: 15, end: 30 },
      { start: 30, end: 40 },
    ]);
    expect(out.map((c) => [c.start, c.end, c.items.length])).toEqual([
      [0, 30, 3],
      [30, 40, 1],
    ]);
  });
});
