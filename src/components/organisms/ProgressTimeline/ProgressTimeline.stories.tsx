import type { Meta, StoryObj } from '@storybook/react';
import { ProgressTimeline, type ProgressTimelineRow } from './ProgressTimeline';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const at = (y: number, m: number, d: number) => Date.UTC(y, m, d);
const short = (ms: number) => {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};
const TODAY = at(2026, 11, 7);

type Goal = {
  title: string;
  start: number;
  due: number;
  pct: number;
  weekly: number[];
  milestones: [string, number, boolean][];
};
const GOALS: Goal[] = [
  {
    title: 'Ship the app',
    start: at(2026, 9, 1),
    due: at(2027, 1, 28),
    pct: 0.38,
    weekly: [3, 5, 4, 6, 2, 7, 5, 6],
    milestones: [
      ['Recurring tasks', at(2026, 11, 8), true],
      ['Dashboard', at(2027, 0, 10), false],
      ['Release', at(2027, 1, 28), false],
    ],
  },
  {
    title: 'Run a half marathon',
    start: at(2026, 10, 1),
    due: at(2027, 3, 11),
    pct: 0.25,
    weekly: [0, 0, 0, 3, 3, 2, 3, 3],
    milestones: [
      ['5K', at(2026, 10, 22), true],
      ['10K', at(2027, 0, 17), false],
      ['Race day', at(2027, 3, 11), false],
    ],
  },
  {
    title: 'Declutter the house',
    start: at(2026, 9, 15),
    due: at(2027, 0, 31),
    pct: 0.7,
    weekly: [2, 4, 3, 1, 2, 1, 3, 2],
    milestones: [
      ['Garage', at(2026, 10, 1), true],
      ['Basement', at(2026, 11, 1), true],
      ['Donation run', at(2027, 0, 31), false],
    ],
  },
];

// The pace math is the app's job; the story does it the simple way.
const ROWS: ProgressTimelineRow[] = GOALS.map((g, i) => {
  const elapsed = (TODAY - g.start) / (g.due - g.start);
  const diff = g.pct - elapsed;
  const projected = g.start + (TODAY - g.start) / g.pct;
  const weeksOff = Math.round((projected - g.due) / 86400000 / 7);
  const behind = diff < -0.05;
  return {
    id: i,
    label: g.title,
    sublabel: `${Math.round(g.pct * 100)}% · ${g.milestones.filter((m) => m[2]).length} of ${g.milestones.length} milestones`,
    status: behind ? `▼ ${weeksOff} weeks behind` : diff > 0.05 ? '▲ ahead of pace' : '● on pace',
    start: g.start,
    end: g.due,
    progress: g.pct,
    endLabel: `due ${short(g.due)}`,
    projectedEnd: behind ? projected : undefined,
    projectedLabel: behind ? `proj. ${short(projected)}` : undefined,
    milestones: g.milestones.map(([label, when, reached]) => ({
      id: label,
      label,
      at: when,
      reached,
    })),
    sparkline: g.weekly,
  };
});

const meta = {
  title: 'Organisms/ProgressTimeline',
  component: ProgressTimeline,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ProgressTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Goals against a steady pace to their due date. Hover a milestone diamond for its name. */
export const Goals: Story = {
  args: {
    ariaLabel: "Each goal's progress along its timeline",
    rows: ROWS,
    domain: [at(2026, 9, 1), at(2027, 4, 1)],
    ticks: Array.from({ length: 7 }, (_, m) => {
      const t = at(2026, 9 + m, 1);
      return { at: t, label: MONTHS[new Date(t).getUTCMonth()] };
    }),
    now: TODAY,
    sparklineTitle: 'Done / week',
  },
  render: (args) => (
    <div style={{ width: 780 }}>
      <ProgressTimeline {...args} />
    </div>
  ),
};

/** Each goal on its own scale, so a six-week goal is as readable as a six-month one. */
export const PerRowScale: Story = {
  args: {
    ariaLabel: "Each goal's progress along its own timeline",
    scale: 'row',
    rows: ROWS.map((r) => ({
      ...r,
      ticks: [r.start, (r.start + r.end) / 2, r.end].map((t) => ({ at: t, label: short(t) })),
    })),
    now: TODAY,
    sparklineTitle: 'Done / week',
  },
  render: (args) => (
    <div style={{ width: 780 }}>
      <ProgressTimeline {...args} />
    </div>
  ),
};
