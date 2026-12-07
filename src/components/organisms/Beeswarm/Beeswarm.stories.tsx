import type { Meta, StoryObj } from '@storybook/react';
import { Beeswarm, type BeeswarmPoint } from './Beeswarm';

const ITEMS: [string, number, number, number][] = [
  ['Renew passport', 34, 45, 6],
  ['Fix the fence', 29, 120, 4],
  ['Write blog post', 26, 90, 2],
  ['Sort photos', 23, 60, 3],
  ['Clean garage', 22, 180, 4],
  ['Learn a new framework', 18, 240, 2],
  ['Call the bank', 15, 20, 6],
  ['Plan trip', 12, 60, 3],
  ['Update resume', 9, 45, 1],
  ['Donate clothes', 7, 30, 4],
  ['Replace bulbs', 5, 15, 4],
  ['Book checkup', 3, 10, 6],
  ['Read the RFC', 2, 40, 1],
  ['Order filters', 1, 10, 4],
  ['Try new recipe', 0, 60, 4],
  ['Refactor tests', 13, 120, 2],
  ['Back up laptop', 20, 30, 2],
  ['Send thank-you', 10, 15, 3],
];

const POINTS: BeeswarmPoint[] = ITEMS.map(([title, age, minutes, cat], i) => ({
  id: i,
  value: age,
  size: minutes,
  color: `var(--juice-chart-cat-${cat})`,
  opacity: age >= 21 ? 1 : age >= 7 ? 0.75 : 0.5,
  label: `${title} · ${minutes}m · ${age === 0 ? 'added today' : `${age} days old`}`,
}));

const meta = {
  title: 'Organisms/Beeswarm',
  component: Beeswarm,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Beeswarm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Unscheduled items by age; dot size is the estimated effort, opacity fades the fresh ones. */
export const Ages: Story = {
  args: {
    ariaLabel: 'Unscheduled items by age',
    domain: [0, 40],
    points: POINTS,
    bands: [
      { from: 0, to: 7, label: 'Fresh' },
      { from: 7, to: 21, label: 'Aging' },
      { from: 21, to: 40, label: 'Stale, 3+ weeks' },
    ],
    ticks: [0, 7, 14, 21, 28, 35].map((d) => ({ value: d, label: d === 0 ? 'today' : `${d}d` })),
  },
  render: (args) => (
    <div style={{ width: 600 }}>
      <Beeswarm {...args} />
    </div>
  ),
};
