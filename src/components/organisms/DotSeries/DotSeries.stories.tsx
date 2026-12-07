import type { Meta, StoryObj } from '@storybook/react';
import { DotSeries, type DotSeriesPoint } from './DotSeries';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const clock = (m: number) => {
  const h = Math.floor(m / 60);
  const mm = Math.round(m % 60);
  return `${h % 12 || 12}:${String(mm).padStart(2, '0')}${h >= 12 ? 'pm' : 'am'}`;
};

const rand = seeded(3);
const POINTS: DotSeriesPoint[] = Array.from({ length: 28 }, (_, i) => {
  const weekend = i % 7 >= 5;
  const value = Math.round((weekend ? 430 : 372) + (rand() - 0.5) * 40);
  return {
    id: i,
    value,
    hollow: weekend,
    label: `Day ${i + 1}${weekend ? ' (weekend)' : ''} · started ${clock(value)}`,
  };
});

const meta = {
  title: 'Organisms/DotSeries',
  component: DotSeries,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof DotSeries>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Start time per day, earlier at the top, with a 7-day average. Hollow dots are weekends. */
export const StartTimes: Story = {
  args: {
    ariaLabel: 'When each day started, last 28 days',
    points: POINTS,
    domain: [330, 480],
    invert: true,
    averageWindow: 7,
    yTicks: [
      { value: 360, label: '6am' },
      { value: 420, label: '7am' },
      { value: 480, label: '8am' },
    ],
    xLabels: [0, 7, 14, 21, 27].map((i) => ({
      index: i,
      label: i === 27 ? 'Today' : `Day ${i + 1}`,
    })),
  },
  render: (args) => (
    <div style={{ width: 540 }}>
      <DotSeries {...args} />
    </div>
  ),
};
