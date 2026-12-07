import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Legend } from './Legend';
import { LegendSwatch } from './LegendSwatch';

const ENTRIES = [
  { label: 'Done', color: ['#3987e5', '#d95926'], mark: 'check' as const },
  { label: 'Planned', color: '#3987e5', variant: 'faint' as const, hint: 'Not started yet' },
];

describe('Legend', () => {
  it('renders every entry with its hint', () => {
    render(<Legend entries={ENTRIES} />);
    expect(screen.getByText('Done')).toBeInTheDocument();
    expect(screen.getByText('Planned')).toBeInTheDocument();
    expect(screen.getByText('Not started yet')).toBeInTheDocument();
  });

  it('has no toggle unless collapsible', () => {
    render(<Legend title="Key" entries={ENTRIES} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Key')).toBeInTheDocument();
  });

  it('toggles open and closed, reflecting aria-expanded', () => {
    const onOpenChange = vi.fn();
    render(<Legend title="Key" collapsible entries={ENTRIES} onOpenChange={onOpenChange} />);
    const toggle = screen.getByRole('button', { name: 'Key' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')?.inert).toBe(true);
  });

  it('respects a controlled open prop', () => {
    render(<Legend title="Key" collapsible open={false} entries={ENTRIES} />);
    const toggle = screen.getByRole('button', { name: 'Key' });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('LegendSwatch', () => {
  it('draws one stripe per color', () => {
    const { container } = render(<LegendSwatch color={['#111', '#222', '#333']} />);
    expect(container.querySelectorAll('clipPath')).toHaveLength(3);
    expect(container.querySelectorAll('g[clip-path]')).toHaveLength(3);
  });

  it('draws the requested mark symbol', () => {
    const { container } = render(<LegendSwatch color="#111" variant="void" mark="strike" />);
    expect(container.querySelector('line')).toBeInTheDocument();
  });
});
