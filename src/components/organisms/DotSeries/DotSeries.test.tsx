import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DotSeries, type DotSeriesPoint } from './DotSeries';

const points: DotSeriesPoint[] = [
  { id: 1, value: 360, label: 'Mon 6am' },
  { id: 2, value: null, label: 'Tue no data' },
  { id: 3, value: 420, label: 'Wed 7am', hollow: true },
];

describe('DotSeries', () => {
  it('skips null points', () => {
    render(<DotSeries ariaLabel="Starts" domain={[330, 480]} points={points} />);
    expect(screen.getAllByRole('img')).toHaveLength(2);
    expect(screen.queryByRole('img', { name: 'Tue no data' })).not.toBeInTheDocument();
  });

  it('puts low values at the top when inverted', () => {
    const { rerender } = render(
      <DotSeries ariaLabel="Starts" domain={[330, 480]} points={points} />
    );
    const y = () => Number(screen.getByRole('img', { name: 'Mon 6am' }).getAttribute('cy'));
    const normal = y();
    rerender(<DotSeries ariaLabel="Starts" domain={[330, 480]} points={points} invert />);
    expect(y()).toBeLessThan(normal);
  });

  it('draws the rolling average only when asked', () => {
    const { container, rerender } = render(
      <DotSeries ariaLabel="Starts" domain={[330, 480]} points={points} />
    );
    expect(container.querySelector('.juice-dotseries-average')).toBeNull();
    rerender(
      <DotSeries ariaLabel="Starts" domain={[330, 480]} points={points} averageWindow={7} />
    );
    expect(container.querySelector('.juice-dotseries-average')).toBeInTheDocument();
  });

  it('marks hollow points and reports focus', () => {
    const onPointFocus = vi.fn();
    render(
      <DotSeries
        ariaLabel="Starts"
        domain={[330, 480]}
        points={points}
        onPointFocus={onPointFocus}
      />
    );
    const wed = screen.getByRole('img', { name: 'Wed 7am' });
    expect(wed.getAttribute('class')).toContain('--hollow');
    fireEvent.focus(wed);
    expect(onPointFocus).toHaveBeenLastCalledWith(points[2]);
  });
});
