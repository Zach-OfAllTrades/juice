import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Streamgraph } from './Streamgraph';

const x = [{ label: 'Mon' }, { label: 'Tue' }, { label: 'Sat', muted: true }];
const series = [
  { id: 'w', label: 'Work', color: '#3987e5', values: [120, 90, 0] },
  { id: 'h', label: 'Home', color: '#c98500', values: [30, 60, 150] },
];

describe('Streamgraph', () => {
  it('draws one layer per series and one hit column per x', () => {
    const { container } = render(<Streamgraph ariaLabel="Time" x={x} series={series} />);
    expect(container.querySelectorAll('.juice-stream-layer')).toHaveLength(2);
    expect(screen.getAllByRole('img')).toHaveLength(3);
    expect(container.querySelector('.juice-stream-axis--muted')).toHaveTextContent('Sat');
  });

  it('names each column with every series value', () => {
    render(<Streamgraph ariaLabel="Time" x={x} series={series} formatValue={(v) => `${v}m`} />);
    expect(screen.getByRole('img', { name: 'Tue: Work 90m, Home 60m' })).toBeInTheDocument();
  });

  it('shows a crosshair and a tooltip for the hovered column, in series order', () => {
    const onColumnFocus = vi.fn();
    const { container } = render(
      <Streamgraph ariaLabel="Time" x={x} series={series} onColumnFocus={onColumnFocus} />
    );
    expect(container.querySelector('.juice-stream-crosshair')).toBeNull();
    fireEvent.focus(screen.getByRole('img', { name: /^Mon/ }));
    expect(onColumnFocus).toHaveBeenLastCalledWith(0);
    expect(container.querySelector('.juice-stream-crosshair')).toBeInTheDocument();
    // The tooltip renders in a portal on the page, not inside the chart.
    const rows = Array.from(document.querySelectorAll('.juice-stream-tip-row')).map(
      (r) => r.textContent
    );
    expect(rows).toEqual(['Work120', 'Home30']);
  });

  it('labels only layers thick enough at the right edge', () => {
    const { container } = render(<Streamgraph ariaLabel="Time" x={x} series={series} />);
    // Work is 0 on the last day, so only Home gets a direct label.
    expect(
      Array.from(container.querySelectorAll('.juice-stream-label')).map((t) => t.textContent)
    ).toEqual(['Home']);
  });
});
