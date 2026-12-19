import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Chip } from '../../atoms/Chip';
import { ChipGroup } from './ChipGroup';

describe('ChipGroup', () => {
  it('is a labelled group of its chips', () => {
    render(
      <ChipGroup label="Filters">
        <Chip>One</Chip>
        <Chip>Two</Chip>
      </ChipGroup>
    );
    const group = screen.getByRole('group', { name: 'Filters' });
    expect(group).toHaveTextContent('OneTwo');
  });

  it('wraps by default and scrolls when asked', () => {
    const { rerender } = render(
      <ChipGroup label="Filters">
        <Chip>One</Chip>
      </ChipGroup>
    );
    expect(screen.getByRole('group')).toHaveClass('juice-chip-group--wrap');

    rerender(
      <ChipGroup label="Filters" overflow="scroll">
        <Chip>One</Chip>
      </ChipGroup>
    );
    expect(screen.getByRole('group')).toHaveClass('juice-chip-group--scroll');
  });
});
