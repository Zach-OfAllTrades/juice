import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StackedBars } from './StackedBars';

const rows = [
  {
    id: 'a',
    label: 'deep-work',
    valueLabel: '15h',
    segments: [
      { id: 'w', label: 'Work', value: 300, color: '#3987e5' },
      { id: 'c', label: 'Coding', value: 600, color: '#d95926' },
    ],
  },
  {
    id: 'b',
    label: 'phone',
    segments: [
      { id: 'm', label: 'Misc', value: 90, color: '#008300' },
      { id: 'z', label: 'Zero', value: 0, color: '#000' },
    ],
  },
];

describe('StackedBars', () => {
  it('puts every row on one shared scale and skips empty segments', () => {
    render(<StackedBars ariaLabel="Tags" rows={rows} />);
    expect(screen.getByRole('img', { name: 'Coding: 600' })).toHaveStyle({
      width: `${(600 / 900) * 100}%`,
    });
    expect(screen.getByRole('img', { name: 'Misc: 90' })).toHaveStyle({ width: '10%' });
    expect(screen.queryByRole('img', { name: /Zero/ })).not.toBeInTheDocument();
    expect(screen.getByText('15h')).toBeInTheDocument();
  });

  it('shows a tooltip for the hovered segment', () => {
    render(<StackedBars ariaLabel="Tags" rows={rows} formatValue={(v) => `${v}m`} />);
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Work: 300m' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Work · 300m');
  });
});
