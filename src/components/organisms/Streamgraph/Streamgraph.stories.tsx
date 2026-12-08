import type { Meta, StoryObj } from '@storybook/react';
import { type StreamSeries, Streamgraph } from './Streamgraph';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const NAMES = ['Work', 'Coding', 'Personal', 'Home', 'Family', 'Misc'];
// [weekday range, weekend range] in minutes
const RANGES: [number, number][][] = [
  [
    [170, 260],
    [0, 30],
  ],
  [
    [60, 150],
    [90, 180],
  ],
  [
    [60, 100],
    [60, 120],
  ],
  [
    [30, 90],
    [110, 180],
  ],
  [
    [60, 120],
    [150, 240],
  ],
  [
    [10, 40],
    [10, 40],
  ],
];
const DAYS = Array.from({ length: 14 }, (_, i) => i);
const weekend = (i: number) => i % 7 >= 5;
const rand = seeded(99);
const SERIES: StreamSeries[] = NAMES.map((label, s) => ({
  id: label,
  label,
  color: `var(--juice-chart-cat-${s + 1})`,
  values: DAYS.map((i) => {
    const [lo, hi] = RANGES[s][weekend(i) ? 1 : 0];
    return Math.round(lo + rand() * (hi - lo));
  }),
}));
const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);

const meta = {
  title: 'Organisms/Streamgraph',
  component: Streamgraph,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Streamgraph>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two weeks of scheduled time by category. Hover a day for every layer's minutes. */
export const TwoWeeks: Story = {
  args: {
    ariaLabel: 'Scheduled minutes per category per day',
    x: DAYS.map((i) => ({
      label: i === 13 ? 'Today' : String(i + 24 > 30 ? i - 6 : i + 24),
      muted: weekend(i),
    })),
    series: SERIES,
    formatValue: dur,
  },
  render: (args) => (
    <div style={{ width: 640 }}>
      <Streamgraph {...args} />
    </div>
  ),
};
