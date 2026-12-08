import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProgressTimeline, type ProgressTimelineRow } from './ProgressTimeline';

const rows: ProgressTimelineRow[] = [
  {
    id: 1,
    label: 'Behind',
    status: 'behind',
    start: 0,
    end: 50,
    progress: 0.5,
    projectedEnd: 80,
    projectedLabel: 'proj. 80',
    endLabel: 'due 50',
    milestones: [
      { id: 'm1', at: 10, label: 'First', reached: true },
      { id: 'm2', at: 40, label: 'Second', reached: false },
    ],
    sparkline: [1, 3, 2],
  },
  { id: 2, label: 'Ahead', start: 0, end: 100, progress: 0.9, projectedEnd: 90 },
];

describe('ProgressTimeline', () => {
  it('fills each track as far as its progress', () => {
    const { container } = render(
      <ProgressTimeline ariaLabel="Goals" domain={[0, 100]} rows={rows} />
    );
    const track = container.querySelectorAll('.juice-pt-track')[0];
    const fill = container.querySelectorAll('.juice-pt-fill')[0];
    const len = (el: Element) => Number(el.getAttribute('x2')) - Number(el.getAttribute('x1'));
    expect(len(fill)).toBeCloseTo(len(track) / 2);
  });

  it('draws a projection only when it overruns the due date', () => {
    const { container } = render(
      <ProgressTimeline ariaLabel="Goals" domain={[0, 100]} rows={rows} />
    );
    expect(container.querySelectorAll('.juice-pt-projection')).toHaveLength(1);
    expect(screen.getByText('proj. 80')).toBeInTheDocument();
  });

  it('marks reached milestones and names them', () => {
    render(<ProgressTimeline ariaLabel="Goals" domain={[0, 100]} rows={rows} />);
    expect(screen.getByRole('img', { name: 'First, reached' }).getAttribute('class')).toContain(
      '--reached'
    );
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Second' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Second');
  });

  it('renders labels, the now line and sparklines', () => {
    const { container } = render(
      <ProgressTimeline ariaLabel="Goals" domain={[0, 100]} rows={rows} now={30} nowLabel="today" />
    );
    expect(screen.getByText('Behind')).toBeInTheDocument();
    expect(screen.getByText('today')).toBeInTheDocument();
    expect(container.querySelectorAll('.juice-pt-spark')).toHaveLength(3);
  });
});
