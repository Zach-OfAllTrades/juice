import type { Meta, StoryObj } from '@storybook/react';
import { type StackedBarRow, StackedBars } from './StackedBars';

const CAT: Record<string, number> = {
  Work: 1,
  Coding: 2,
  Personal: 3,
  Home: 4,
  Family: 5,
  Misc: 6,
};
const DATA: [string, Record<string, number>][] = [
  ['deep-work', { Work: 380, Coding: 520 }],
  ['outdoors', { Personal: 200, Family: 90 }],
  ['errands', { Home: 120, Family: 60, Misc: 40 }],
  ['phone', { Work: 60, Misc: 80, Family: 30 }],
];
const dur = (m: number) =>
  m >= 60 ? `${Math.floor(m / 60)}h ${m % 60 ? `${m % 60}m` : ''}`.trim() : `${m}m`;

const ROWS: StackedBarRow[] = DATA.map(([tag, by]) => ({
  id: tag,
  label: tag,
  valueLabel: dur(Object.values(by).reduce((a, v) => a + v, 0)),
  segments: Object.entries(by).map(([cat, value]) => ({
    id: cat,
    label: cat,
    value,
    color: `var(--juice-chart-cat-${CAT[cat]})`,
  })),
}));

const meta = {
  title: 'Organisms/StackedBars',
  component: StackedBars,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof StackedBars>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Tags used across categories, on one shared scale. */
export const TagsAcrossCategories: Story = {
  args: { ariaLabel: 'Tags used across categories', rows: ROWS, formatValue: dur },
  render: (args) => (
    <div style={{ width: 420 }}>
      <StackedBars {...args} />
    </div>
  ),
};
