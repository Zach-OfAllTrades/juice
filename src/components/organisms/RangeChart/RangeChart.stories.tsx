import type { Meta, StoryObj } from '@storybook/react';
import { RangeChart, type RangeRow } from './RangeChart';

const hm = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};
const clock = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const signed = (m: number) => (m === 0 ? 'on time' : `${m > 0 ? '+' : '−'}${Math.abs(m)}m`);

const PLAN: [string, string, string, number, string | null][] = [
  ['Morning routine', '06:00', '06:30', 3, '06:28'],
  ['Workout', '06:30', '07:15', 3, '07:13'],
  ['School run', '07:30', '08:00', 5, '08:05'],
  ['Deep work: sync API', '08:00', '09:30', 1, '10:05'],
  ['Standup + inbox', '09:30', '10:00', 1, '10:22'],
  ['Prototype', '10:00', '11:30', 2, '11:55'],
  ['Lunch walk', '12:00', '12:30', 3, '12:41'],
  ['Meal plan', '12:30', '13:00', 4, null],
  ['Review prep', '13:00', '14:30', 1, '14:22'],
];

const ROWS: RangeRow[] = PLAN.map(([label, s, e, cat, actual], i) => {
  const start = hm(s);
  const end = hm(e);
  const marker = actual ? hm(actual) : null;
  const slip = marker === null ? null : marker - end;
  return {
    id: i,
    label,
    start,
    end,
    marker,
    color: `var(--juice-chart-cat-${cat})`,
    hatched: marker === null,
    annotation: slip === null ? 'missed' : signed(slip),
    emphasis: slip !== null && slip > 15,
    tooltip:
      marker === null || slip === null
        ? `${label}: planned ${clock(start)}–${clock(end)}, never marked done`
        : `${label}: planned ${clock(start)}–${clock(end)}, done at ${clock(marker)} (${signed(slip)})`,
  };
});

const meta = {
  title: 'Organisms/RangeChart',
  component: RangeChart,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof RangeChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each bar is a planned block; the dot is when it was actually done. Dashed lines are overruns. */
export const PlanVsActual: Story = {
  args: {
    ariaLabel: "Each task's planned block next to when it was done",
    rows: ROWS,
    domain: [360, 900],
    ticks: Array.from({ length: 10 }, (_, k) => ({ at: 360 + k * 60, label: `${6 + k}:00` })),
  },
  render: (args) => (
    <div style={{ width: 900 }}>
      <RangeChart {...args} />
    </div>
  ),
};
