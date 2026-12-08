import type { Meta, StoryObj } from '@storybook/react';
import { StatCard, StatGrid } from './StatGrid';

const meta = {
  title: 'Molecules/StatGrid',
  component: StatGrid,
  tags: ['autodocs'],
  // Stories compose their own children in `render`; this only satisfies the required prop.
  args: { children: null },
} satisfies Meta<typeof StatGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <StatGrid>
      <StatCard label="Net Worth" value="$128,400" tone="positive" />
      <StatCard label="Monthly Income" value="$6,200" tone="positive" />
      <StatCard label="Monthly Spending" value="$4,850" tone="negative" />
      <StatCard label="Savings Rate" value="21.8%" tone="positive" />
      <StatCard label="Available Credit" value="$9,400" />
      <StatCard label="Cash Balance" value="$3,120" tone="positive" />
    </StatGrid>
  ),
};

/** `compact` for stats inside another card or a narrow column. */
export const Compact: Story = {
  render: () => (
    <div style={{ width: 360 }}>
      <StatGrid compact>
        <StatCard label="blocks done" value="8 / 19" />
        <StatCard label="missed" value="1" />
        <StatCard label="won't do" value="1" />
        <StatCard label="day started" value="06:12" />
      </StatGrid>
    </div>
  ),
};
