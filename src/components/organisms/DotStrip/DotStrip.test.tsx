import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DotStrip } from './DotStrip';

const rows = [
  {
    id: 'a',
    label: 'Stretch',
    sublabel: 'Daily',
    value: '67%',
    meta: '2/3',
    color: '#199e70',
    cells: [
      { state: 'filled' as const, label: 'Mon: done' },
      null,
      { state: 'open' as const, label: 'Wed: missed' },
      { state: 'future' as const, label: 'Thu: upcoming' },
    ],
  },
];

describe('DotStrip', () => {
  it('renders row labels, values and one dot per occurrence', () => {
    render(<DotStrip ariaLabel="Routines" rows={rows} />);
    expect(screen.getByRole('group', { name: 'Routines' })).toBeInTheDocument();
    expect(screen.getByText('Stretch')).toBeInTheDocument();
    expect(screen.getByText('67%')).toBeInTheDocument();
    expect(screen.getAllByRole('img')).toHaveLength(3);
  });

  it('styles each dot by its state', () => {
    const { container } = render(<DotStrip ariaLabel="Routines" rows={rows} />);
    expect(container.querySelector('.juice-dotstrip-dot--filled')).toBeInTheDocument();
    expect(container.querySelector('.juice-dotstrip-dot--open')).toBeInTheDocument();
    expect(container.querySelector('.juice-dotstrip-dot--future')).toBeInTheDocument();
  });

  it('shows a tooltip for the hovered dot', () => {
    render(<DotStrip ariaLabel="Routines" rows={rows} />);
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Wed: missed' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Wed: missed');
  });

  it('shades the highlighted column and labels columns', () => {
    const { container } = render(
      <DotStrip
        ariaLabel="Routines"
        rows={rows}
        highlightColumn={3}
        columnLabels={[{ column: 0, label: 'Nov 9' }]}
      />
    );
    expect(container.querySelectorAll('.juice-dotstrip-highlight').length).toBeGreaterThan(0);
    expect(screen.getByText('Nov 9')).toBeInTheDocument();
  });

  it('makes dots buttons that report their row and column when onCellClick is set', () => {
    const onCellClick = vi.fn();
    render(<DotStrip ariaLabel="Routines" rows={rows} onCellClick={onCellClick} />);
    const missed = screen.getByRole('button', { name: 'Wed: missed' });
    fireEvent.click(missed);
    fireEvent.keyDown(missed, { key: ' ' });
    expect(onCellClick).toHaveBeenCalledTimes(2);
    expect(onCellClick).toHaveBeenCalledWith(rows[0], 2);
  });
});
