import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Mosaic, type MosaicGroup } from './Mosaic';

const groups: MosaicGroup[] = [
  {
    id: 'small',
    label: 'Small',
    color: '#d95926',
    tiles: [{ id: 'x', label: 'x', value: 100 }],
  },
  {
    id: 'big',
    label: 'Big',
    color: '#3987e5',
    tiles: [
      { id: 'rest', label: 'untagged', value: 100, muted: true },
      { id: 'b', label: 'b', value: 100 },
      { id: 'a', label: 'a', value: 200 },
    ],
  },
  { id: 'empty', label: 'Empty', color: '#199e70', tiles: [] },
];

describe('Mosaic', () => {
  it('sorts groups by size, drops empty ones, and sizes columns by share', () => {
    const { container } = render(<Mosaic ariaLabel="Mix" groups={groups} />);
    const headers = Array.from(container.querySelectorAll('.juice-mosaic-group')).map(
      (t) => t.textContent
    );
    expect(headers).toEqual(['Big', 'Small']);
    const big = screen.getByRole('img', { name: /Big › a/ });
    const small = screen.getByRole('img', { name: /Small › x/ });
    expect(Number(big.getAttribute('width'))).toBeCloseTo(Number(small.getAttribute('width')) * 4);
  });

  it('orders tiles by size with muted tiles last', () => {
    render(<Mosaic ariaLabel="Mix" groups={groups} />);
    const y = (name: RegExp) => Number(screen.getByRole('img', { name }).getAttribute('y'));
    expect(y(/Big › a/)).toBeLessThan(y(/Big › b/));
    expect(y(/Big › b/)).toBeLessThan(y(/Big › untagged/));
    expect(screen.getByRole('img', { name: /untagged/ }).getAttribute('class')).toContain(
      '--muted'
    );
  });

  it('describes share within the group', () => {
    render(<Mosaic ariaLabel="Mix" groups={groups} formatValue={(v) => `${v}m`} />);
    fireEvent.pointerEnter(screen.getByRole('img', { name: /Big › a/ }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('200m · 50% of Big');
  });
});
