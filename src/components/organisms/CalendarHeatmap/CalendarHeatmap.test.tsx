import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CalendarHeatmap, type HeatmapDay } from './CalendarHeatmap';

// 2026-11-30 is a Monday.
const days: HeatmapDay[] = [
  { date: '2026-11-30', value: 0.1, label: 'Nov 30' },
  { date: '2026-12-01', value: 0.5, label: 'Dec 1', marked: true },
  { date: '2026-12-02', value: 0.95, label: 'Dec 2' },
  { date: '2026-12-03', value: null, label: 'Dec 3' },
  { date: '2026-12-04', value: null, label: 'Dec 4', future: true },
];

describe('CalendarHeatmap', () => {
  it('maps values onto ramp steps', () => {
    const { container } = render(<CalendarHeatmap ariaLabel="Days" days={days} />);
    const cls = (name: string) => screen.getByRole('img', { name }).getAttribute('class') ?? '';
    expect(cls('Nov 30')).toContain('step-1');
    expect(cls('Dec 1')).toContain('step-3');
    expect(cls('Dec 2')).toContain('step-5');
    expect(cls('Dec 3')).toContain('--empty');
    expect(cls('Dec 4')).toContain('--future');
    expect(container.querySelectorAll('.juice-heatmap-mark')).toHaveLength(1);
  });

  it('starts the first week on the right weekday row', () => {
    render(
      <CalendarHeatmap ariaLabel="Days" days={[{ date: '2026-12-02', value: 1, label: 'Wed' }]} />
    );
    // Wednesday is row 2: 22 + 2 * 28
    expect(screen.getByRole('img', { name: 'Wed' })).toHaveAttribute('y', '78');
  });

  it('labels the month where it starts', () => {
    render(<CalendarHeatmap ariaLabel="Days" days={days} />);
    expect(screen.getByText('Nov')).toBeInTheDocument();
    expect(screen.getByText('Dec')).toBeInTheDocument();
  });

  it('reports the focused day', () => {
    const onDayFocus = vi.fn();
    render(<CalendarHeatmap ariaLabel="Days" days={days} onDayFocus={onDayFocus} hideTooltip />);
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Dec 2' }));
    expect(onDayFocus).toHaveBeenLastCalledWith(days[2]);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
