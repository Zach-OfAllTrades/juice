import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RangeChart, type RangeRow } from './RangeChart';

const rows: RangeRow[] = [
  { id: 1, label: 'On time', start: 0, end: 50, marker: 40, color: '#3987e5', annotation: '−10m' },
  {
    id: 2,
    label: 'Late',
    start: 50,
    end: 60,
    marker: 90,
    color: '#d95926',
    annotation: '+30m',
    emphasis: true,
  },
  {
    id: 3,
    label: 'Never',
    start: 60,
    end: 80,
    color: '#199e70',
    hatched: true,
    annotation: 'missed',
  },
];

describe('RangeChart', () => {
  it('draws a bar per row and a marker only where there is one', () => {
    const { container } = render(<RangeChart ariaLabel="Plan" domain={[0, 100]} rows={rows} />);
    expect(container.querySelectorAll('.juice-range-chart-bar')).toHaveLength(3);
    expect(container.querySelectorAll('.juice-range-chart-marker')).toHaveLength(2);
    expect(screen.getByText('missed')).toBeInTheDocument();
  });

  it('dashes the link only when the marker overruns the range', () => {
    const { container } = render(<RangeChart ariaLabel="Plan" domain={[0, 100]} rows={rows} />);
    const links = container.querySelectorAll('.juice-range-chart-link');
    expect(links[0].getAttribute('class')).not.toContain('--over');
    expect(links[1].getAttribute('class')).toContain('--over');
  });

  it('hatches rows that ask for it and emphasizes chosen annotations', () => {
    const { container } = render(<RangeChart ariaLabel="Plan" domain={[0, 100]} rows={rows} />);
    expect(container.querySelectorAll('rect[style*="url(#"]')).toHaveLength(1);
    expect(screen.getByText('+30m').getAttribute('class')).toContain('--emphasis');
  });

  it('reports the focused row and shows its tooltip', () => {
    const onRowFocus = vi.fn();
    render(
      <RangeChart
        ariaLabel="Plan"
        domain={[0, 100]}
        rows={[{ ...rows[1], tooltip: 'Late: 30 minutes over' }]}
        onRowFocus={onRowFocus}
      />
    );
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Late' }));
    expect(onRowFocus).toHaveBeenLastCalledWith(expect.objectContaining({ id: 2 }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Late: 30 minutes over');
  });
});
