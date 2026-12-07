import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Beeswarm, type BeeswarmPoint, packBeeswarm } from './Beeswarm';

const pts: BeeswarmPoint[] = [1, 2, 3, 4, 5].map((id) => ({
  id,
  value: 10,
  size: id * 10,
  color: '#3987e5',
  label: `Item ${id}`,
}));

describe('packBeeswarm', () => {
  it('keeps dots at the same value from overlapping', () => {
    const placed = packBeeswarm(pts, (v) => v * 10, 100, 100);
    for (const a of placed) {
      for (const b of placed) {
        if (a === b) continue;
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(a.r + b.r);
      }
    }
  });

  it('is deterministic', () => {
    const f = (v: number) => v * 10;
    expect(packBeeswarm(pts, f, 100, 100)).toEqual(packBeeswarm(pts, f, 100, 100));
  });
});

describe('Beeswarm', () => {
  it('draws a labelled dot per point plus bands and ticks', () => {
    render(
      <Beeswarm
        ariaLabel="Ages"
        domain={[0, 40]}
        points={pts}
        bands={[{ from: 0, to: 7, label: 'Fresh' }]}
        ticks={[{ value: 0, label: 'today' }]}
      />
    );
    expect(screen.getAllByRole('img')).toHaveLength(5);
    expect(screen.getByText('Fresh')).toBeInTheDocument();
    expect(screen.getByText('today')).toBeInTheDocument();
  });

  it('shows a tooltip on hover', () => {
    render(<Beeswarm ariaLabel="Ages" domain={[0, 40]} points={pts} />);
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Item 3' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Item 3');
  });
});
