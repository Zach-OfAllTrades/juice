import type { Meta, StoryObj } from '@storybook/react';
import { type DotState, DotStrip, type DotStripRow } from './DotStrip';

/** Seeded so the story renders the same every time. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const TODAY = 28;
const DAYS = 35;
const MONTH_DAY = (i: number) => `Nov ${9 + i}`;

const TEMPLATES = [
  { name: 'Morning routine', freq: 'Daily', cat: 3, rate: 0.92, on: () => true },
  {
    name: 'Workout',
    freq: 'Mon, Wed, Fri',
    cat: 3,
    rate: 0.75,
    on: (i: number) => [0, 2, 4].includes(i % 7),
  },
  { name: 'Inbox zero', freq: 'Weekdays', cat: 1, rate: 0.6, on: (i: number) => i % 7 < 5 },
  { name: 'Reading', freq: 'Daily', cat: 5, rate: 0.82, on: () => true },
  { name: 'Weekly review', freq: 'Sundays', cat: 2, rate: 0.5, on: (i: number) => i % 7 === 6 },
];

const ROWS: DotStripRow[] = TEMPLATES.map((t, row) => {
  const rand = seeded(7 + row);
  let done = 0;
  let total = 0;
  const cells = Array.from({ length: DAYS }, (_, i) => {
    if (!t.on(i)) return null;
    const r = rand();
    let state: DotState;
    if (i > TODAY) state = 'future';
    else if (i === TODAY) state = 'dashed';
    else state = r < t.rate ? 'filled' : r < t.rate + 0.06 ? 'void' : 'open';
    if (state === 'filled' || state === 'open') {
      total++;
      if (state === 'filled') done++;
    }
    const word = {
      filled: 'done',
      open: 'missed',
      void: "won't do",
      dashed: 'scheduled today',
      future: 'upcoming',
    }[state];
    return { state, label: `${t.name} · ${MONTH_DAY(i)} · ${word}` };
  });
  return {
    id: t.name,
    label: t.name,
    sublabel: t.freq,
    value: total ? `${Math.round((done / total) * 100)}%` : '–',
    meta: `${done}/${total}`,
    color: `var(--juice-chart-cat-${t.cat})`,
    cells,
  };
});

const meta = {
  title: 'Organisms/DotStrip',
  component: DotStrip,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof DotStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Five weeks of recurring routines. Hover a dot for its date and outcome; today is shaded. */
export const Routines: Story = {
  args: {
    ariaLabel: 'Recurring routines, last four weeks',
    rows: ROWS,
    highlightColumn: TODAY,
    columnLabels: [0, 7, 14, 21, 28].map((c) => ({
      column: c,
      label: c === TODAY ? 'Today' : MONTH_DAY(c),
    })),
  },
};

/** `fill` spreads the same dots across the whole container, for a strip in a full-width card. */
export const Fill: Story = {
  args: { ...Routines.args, fill: true },
};
