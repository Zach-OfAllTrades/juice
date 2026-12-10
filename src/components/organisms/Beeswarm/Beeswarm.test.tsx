import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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

  it('keeps every dot inside the plot vertically', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ ...pts[0], id: i, size: 60 }));
    for (const d of packBeeswarm(many, () => 100, 100, 40)) {
      expect(Math.abs(d.y - 100) + d.r).toBeLessThanOrEqual(40);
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

  it('keeps dots at the ends of the domain inside the outer bands', () => {
    const edge = [
      { ...pts[4], id: 'lo', value: 0 },
      { ...pts[4], id: 'hi', value: 40 },
    ];
    const { container } = render(
      <Beeswarm
        ariaLabel="Ages"
        domain={[0, 40]}
        points={edge}
        bands={[
          { from: 0, to: 20, label: 'A' },
          { from: 20, to: 40, label: 'B' },
        ]}
      />
    );
    const [a, b] = Array.from(container.querySelectorAll('.juice-beeswarm-band')).map((r) => ({
      left: Number(r.getAttribute('x')),
      right: Number(r.getAttribute('x')) + Number(r.getAttribute('width')),
    }));
    const dots = container.querySelectorAll('.juice-beeswarm-dot');
    const box = (i: number) => {
      const cx = Number(dots[i].getAttribute('cx'));
      const r = Number(dots[i].getAttribute('r'));
      return { left: cx - r, right: cx + r };
    };
    expect(box(0).left).toBeGreaterThanOrEqual(a.left);
    expect(box(1).right).toBeLessThanOrEqual(b.right);
  });

  it('shows a tooltip on hover', () => {
    render(<Beeswarm ariaLabel="Ages" domain={[0, 40]} points={pts} />);
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Item 3' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Item 3');
  });

  it("draws at its container's width, so text keeps its size", () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(900);
    const { container } = render(
      <Beeswarm
        ariaLabel="Ages"
        domain={[0, 10]}
        points={[{ id: 1, value: 5, color: '#000', label: 'A' }]}
      />
    );
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 900 250');
    spy.mockRestore();
  });
});
