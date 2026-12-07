import { describe, expect, it } from 'vitest';
import { computeOverlapLayout } from './overlapLayout';

const item = (id: number, start: number, end: number) => ({ id, start, end });

describe('computeOverlapLayout', () => {
  it('returns an empty map for no items', () => {
    expect(computeOverlapLayout([]).size).toBe(0);
  });

  it('gives a solo item the full width', () => {
    expect(computeOverlapLayout([item(1, 540, 600)]).get(1)).toEqual({
      columnIndex: 0,
      columnCount: 1,
    });
  });

  it('splits two overlapping items into separate lanes', () => {
    const layout = computeOverlapLayout([item(1, 540, 600), item(2, 555, 585)]);
    expect(layout.get(1)).toEqual({ columnIndex: 0, columnCount: 2 });
    expect(layout.get(2)).toEqual({ columnIndex: 1, columnCount: 2 });
  });

  it('treats back-to-back items as not overlapping', () => {
    const layout = computeOverlapLayout([item(1, 540, 600), item(2, 600, 660)]);
    expect(layout.get(1)).toEqual({ columnIndex: 0, columnCount: 1 });
    expect(layout.get(2)).toEqual({ columnIndex: 0, columnCount: 1 });
  });

  it('reuses a freed lane once its occupant ends', () => {
    const layout = computeOverlapLayout([item(1, 540, 570), item(2, 540, 600), item(3, 570, 600)]);
    expect(layout.get(1)).toEqual({ columnIndex: 0, columnCount: 2 });
    expect(layout.get(2)).toEqual({ columnIndex: 1, columnCount: 2 });
    expect(layout.get(3)).toEqual({ columnIndex: 0, columnCount: 2 });
  });

  it('clusters transitively overlapping items together', () => {
    // A overlaps B and B overlaps C, but A and C don't touch: all share one cluster.
    const layout = computeOverlapLayout([item(1, 540, 600), item(2, 590, 660), item(3, 650, 720)]);
    expect([1, 2, 3].map((id) => layout.get(id)?.columnCount)).toEqual([2, 2, 2]);
    expect(layout.get(3)?.columnIndex).toBe(0);
  });

  it('keeps separate clusters independent', () => {
    const layout = computeOverlapLayout([item(1, 540, 600), item(2, 840, 900), item(3, 840, 900)]);
    expect(layout.get(1)).toEqual({ columnIndex: 0, columnCount: 1 });
    expect(layout.get(2)?.columnCount).toBe(2);
    expect(layout.get(3)?.columnCount).toBe(2);
  });

  it('does not depend on input order', () => {
    const a = [item(1, 540, 570), item(2, 540, 600), item(3, 570, 600)];
    const reversed = computeOverlapLayout([...a].reverse());
    expect(reversed).toEqual(computeOverlapLayout(a));
  });

  it('works with any id type', () => {
    const layout = computeOverlapLayout([
      { id: 'meeting', start: 0, end: 10 },
      { id: 'squats', start: 2, end: 4 },
    ]);
    expect(layout.get('squats')).toEqual({ columnIndex: 1, columnCount: 2 });
  });
});
