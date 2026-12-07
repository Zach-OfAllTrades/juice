import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChartTooltip } from './ChartTooltip';
import { useChartHover } from './useChartHover';

type Point = { id: string; label: string };
const POINTS: Point[] = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
];

function Chart() {
  const { frameProps, bind, hover } = useChartHover<Point>({ getKey: (p) => p.id });
  return (
    <div {...frameProps} data-testid="frame">
      <svg aria-label="Points" role="img">
        {POINTS.map((p) => (
          <rect key={p.id} data-testid={p.id} {...bind({ ...p })} />
        ))}
      </svg>
      <ChartTooltip hover={hover} render={(p) => p.label} />
    </div>
  );
}

describe('ChartTooltip', () => {
  it('renders nothing until a mark is hovered', () => {
    render(<Chart />);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('shows the hovered item and links it with aria-describedby', () => {
    render(<Chart />);
    fireEvent.pointerEnter(screen.getByTestId('b'));
    const tip = screen.getByRole('tooltip');
    expect(tip).toHaveTextContent('Beta');
    expect(screen.getByTestId('b')).toHaveAttribute('aria-describedby', tip.id);
    expect(screen.getByTestId('a')).not.toHaveAttribute('aria-describedby');
  });

  it('hides on pointer leave', () => {
    render(<Chart />);
    fireEvent.pointerEnter(screen.getByTestId('a'));
    fireEvent.pointerLeave(screen.getByTestId('a'));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens on keyboard focus and closes on Escape', () => {
    render(<Chart />);
    const mark = screen.getByTestId('a');
    expect(mark).toHaveAttribute('tabindex', '0');
    fireEvent.focus(mark);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Alpha');
    fireEvent.keyDown(mark, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
