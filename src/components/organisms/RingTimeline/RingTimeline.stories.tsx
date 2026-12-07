import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Legend } from '../../molecules/Legend';
import { type RingFocus, type RingItem, RingTimeline, type RingTrackItem } from './RingTimeline';

const DAY: [number, number] = [360, 1320];
const hm = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};
const clock = (m: number) => {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h % 12 || 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''}${h >= 12 ? 'pm' : 'am'}`;
};
const TICKS = Array.from({ length: 17 }, (_, i) => {
  const h = i + 6;
  return { at: h * 60, label: h % 2 ? undefined : `${h % 12 || 12}${h >= 12 ? 'p' : 'a'}` };
});
const cat = (n: number) => `var(--juice-chart-cat-${n})`;

type Outcome = 'done' | 'missed' | 'skipped';
type Block = {
  id: number;
  title: string;
  start: number;
  end: number;
  cat: number;
  outcome?: Outcome;
};

const SCHEDULE: Block[] = (
  [
    ['Morning routine', '06:00', '06:30', 3],
    ['Workout', '06:30', '07:15', 3],
    ['School run', '07:30', '08:00', 5],
    ['Deep work', '08:00', '09:30', 1],
    ['Standup', '09:30', '10:00', 1],
    ['Prototype', '10:00', '11:30', 2],
    ['Inbox', '11:30', '12:00', 1, 'skipped'],
    ['Lunch', '12:00', '12:30', 3],
    ['Meal plan', '12:30', '13:00', 4, 'missed'],
    ['Review prep', '13:00', '14:30', 1],
    ['Refactor', '14:30', '15:30', 2],
    ['Code review', '14:45', '15:15', 2],
    ['Phone call', '15:30', '16:00', 6],
    ['Pickup', '16:00', '17:00', 5],
    ['Dinner', '17:30', '18:30', 4],
    ['Groceries', '17:45', '18:15', 4],
    ['Call family', '18:00', '18:20', 3],
    ['Pay bill', '18:00', '18:15', 6],
    ['Reading', '19:00', '19:30', 5],
    ['Side project', '20:00', '21:00', 2],
  ] as const
).map(([title, s, e, c, outcome], i) => ({
  id: i + 1,
  title,
  start: hm(s),
  end: hm(e),
  cat: c,
  outcome: outcome as Outcome | undefined,
}));

const TRACK: (Omit<RingTrackItem<number>, 'faint'> & { title: string })[] = [
  {
    id: 101,
    title: 'Laundry',
    label: 'Laundry',
    start: hm('09:00'),
    end: hm('11:00'),
    color: cat(4),
  },
  {
    id: 102,
    title: 'Dishwasher',
    label: 'Dishwasher',
    start: hm('19:30'),
    end: hm('21:00'),
    color: cat(4),
  },
];

function statusAt(b: Block, now: number) {
  if (b.end <= now) return b.outcome ?? 'done';
  if (b.start <= now) return 'active';
  return 'pending';
}

function toItems(blocks: Block[], now: number): RingItem<number>[] {
  return blocks.map((b) => {
    const s = statusAt(b, now);
    return {
      id: b.id,
      start: b.start,
      end: b.end,
      color: cat(b.cat),
      label: `${b.title}, ${clock(b.start)} to ${clock(b.end)}`,
      ...(s === 'done' && { mark: 'check' as const }),
      ...(s === 'active' && { emphasis: true }),
      ...(s === 'pending' && { variant: 'faint' as const }),
      ...(s === 'missed' && { variant: 'hatched' as const }),
      ...(s === 'skipped' && { variant: 'void' as const, mark: 'strike' as const }),
    };
  });
}

const kicker = {
  fontSize: 12,
  letterSpacing: '0.06em',
  textTransform: 'uppercase' as const,
  color: 'var(--juice-color-text-subtle)',
};

function Center({
  focus,
  now,
  blocks,
}: { focus: RingFocus<number> | null; now: number; blocks: Block[] }) {
  const all = [...blocks, ...TRACK.map((t) => ({ ...t, cat: 4 }))];
  let shown: Block[];
  let title: string;
  if (focus?.kind === 'overflow') {
    shown = blocks.filter((b) => focus.ids.includes(b.id));
    title = `${clock(focus.start)} – ${clock(focus.end)}`;
  } else if (focus) {
    shown = all.filter((b) => b.id === focus.id);
    title = 'Hovered';
  } else {
    shown = blocks.filter((b) => statusAt(b, now) === 'active');
    title = shown.length ? 'Happening now' : 'Nothing running';
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
      <span style={kicker}>{title}</span>
      {shown.length === 1 && (
        <>
          <strong style={{ fontSize: 22, lineHeight: 1.15 }}>{shown[0].title}</strong>
          <span style={{ color: 'var(--juice-color-text-subtle)' }}>
            {clock(shown[0].start)} – {clock(shown[0].end)}
          </span>
        </>
      )}
      {shown.length > 1 && (
        <>
          <strong style={{ fontSize: 22 }}>{shown.length} at once</strong>
          {shown.slice(0, 4).map((b) => (
            <span key={b.id} style={{ fontSize: 13 }}>
              {b.title}
            </span>
          ))}
        </>
      )}
    </div>
  );
}

function Day({
  now,
  blocks = SCHEDULE,
  maxLanes,
}: { now: number; blocks?: Block[]; maxLanes?: number }) {
  const [focus, setFocus] = useState<RingFocus<number> | null>(null);
  const track = TRACK.map((t) => ({ ...t, faint: t.start > now }));
  return (
    <div style={{ width: 'min(560px, 100%)', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <RingTimeline
        ariaLabel="The day from 6am to 10pm"
        range={DAY}
        now={now}
        ticks={TICKS}
        gapLabel="overnight"
        items={toItems(blocks, now)}
        track={track}
        maxLanes={maxLanes}
        onFocusChange={setFocus}
        center={<Center focus={focus} now={now} blocks={blocks} />}
        centerKey={focus ? JSON.stringify(focus) : 'now'}
      />
      <Legend
        title="Key"
        collapsible
        entries={[
          { label: 'Done', color: [1, 2, 3, 4].map(cat), mark: 'check' },
          { label: 'Scheduled', color: [1, 2, 3, 4].map(cat), variant: 'faint' },
          { label: 'Missed', color: [1, 2, 3, 4].map(cat), variant: 'hatched' },
          { label: "Won't do", variant: 'void', mark: 'strike' },
          { label: 'Background', color: cat(4), variant: 'dashed' },
          { label: 'Now', color: 'var(--juice-color-text)', variant: 'line' },
        ]}
      >
        Hover or tab to a block or a +N badge to inspect it.
      </Legend>
    </div>
  );
}

const meta = {
  title: 'Organisms/RingTimeline',
  component: RingTimeline,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  // Stories build their own items in `render`; this only satisfies the required props.
  args: { ariaLabel: 'Ring timeline', range: DAY, items: [] },
} satisfies Meta<typeof RingTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A full day. Hover a block, the dashed inner track or the +1 badge: the center follows. Use the `now` control to move the hand. */
export const Day_: Story = {
  name: 'Day',
  args: { now: 890 },
  argTypes: { now: { control: { type: 'range', min: 360, max: 1320, step: 5 } } },
  render: (args) => <Day now={args.now ?? 890} />,
};

/** Overlapping blocks share the band as lanes. */
export const DoubleBooked: Story = {
  render: () => (
    <Day
      now={600}
      blocks={[
        { id: 1, title: 'Meeting', start: 540, end: 660, cat: 1 },
        { id: 2, title: 'Exercise break', start: 570, end: 590, cat: 3 },
        { id: 3, title: 'Errand', start: 720, end: 780, cat: 6 },
        { id: 4, title: 'Call', start: 740, end: 770, cat: 5 },
        { id: 5, title: 'Lunch', start: 750, end: 800, cat: 4 },
      ]}
    />
  ),
};

/** Past `maxLanes`, the rest collect in a +N badge; hovering it reports every item in the slot. */
export const Overflow: Story = {
  render: () => (
    <Day
      now={700}
      maxLanes={3}
      blocks={[1, 2, 3, 4, 5, 6].map((n) => ({
        id: n,
        title: `Item ${n}`,
        start: 780,
        end: 840 + n * 5,
        cat: n,
      }))}
    />
  ),
};

export const Empty: Story = {
  render: () => <Day now={480} blocks={[]} />,
};
