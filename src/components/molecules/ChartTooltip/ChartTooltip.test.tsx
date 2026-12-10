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

  it('renders into the page, outside a clipping frame', () => {
    render(<Chart />);
    fireEvent.pointerEnter(screen.getByTestId('a'));
    const tip = screen.getByRole('tooltip');
    expect(screen.getByTestId('frame')).not.toContainElement(tip);
    expect(tip.parentElement).toBe(document.body);
    expect(tip).toHaveClass('juice-chart-tooltip--page');
  });

  it('renders inside the dialog a chart sits in, so it stacks above that dialog', () => {
    render(
      <dialog open aria-label="Details" data-testid="dialog">
        <Chart />
      </dialog>
    );
    fireEvent.pointerEnter(screen.getByTestId('a'));
    const tip = screen.getByRole('tooltip');
    expect(tip.parentElement).toBe(screen.getByTestId('dialog'));
    expect(tip).toHaveClass('juice-chart-tooltip--dialog');
  });

  it('stays open when the page scrolls, e.g. when focus scrolls a mark into view', () => {
    render(<Chart />);
    fireEvent.focus(screen.getByTestId('a'));
    fireEvent.scroll(window);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Alpha');
  });
});
