import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { CalendarHeatmap, type HeatmapDay } from './CalendarHeatmap';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const START = Date.UTC(2026, 8, 14); // a Monday
const TODAY = 77;
const iso = (i: number) => new Date(START + i * 86400000).toISOString().slice(0, 10);

const rand = seeded(42);
const DAYS: HeatmapDay[] = Array.from({ length: 84 }, (_, i) => {
  const weekend = i % 7 >= 5;
  const value = Math.min(1, Math.max(0, (weekend ? 0.5 : 0.72) + (rand() - 0.5) * 0.6));
  const marked = rand() < 0.55;
  const date = iso(i);
  if (i > TODAY) return { date, value: null, future: true, label: `${date}: upcoming` };
  return {
    date,
    value,
    marked,
    label: `${date}: ${Math.round(value * 100)}% done${marked ? ' · gratitude written' : ''}`,
  };
});

const meta = {
  title: 'Organisms/CalendarHeatmap',
  component: CalendarHeatmap,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof CalendarHeatmap>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Twelve weeks of completion. The dot marks days where something else was true. */
export const TwelveWeeks: Story = {
  args: {
    ariaLabel: 'Completion by day, last 12 weeks',
    days: DAYS,
    highlightDate: iso(TODAY),
    thresholds: [0.4, 0.6, 0.75, 0.9],
    markLabel: 'gratitude written',
  },
  render: (args) => (
    <div style={{ width: 380 }}>
      <CalendarHeatmap {...args} />
    </div>
  ),
};

function WithDetail() {
  const [day, setDay] = useState<HeatmapDay | null>(null);
  return (
    <div style={{ width: 380, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <CalendarHeatmap
        ariaLabel="Completion by day"
        days={DAYS}
        highlightDate={iso(TODAY)}
        onDayFocus={setDay}
        hideTooltip
      />
      <div style={{ minHeight: 24, color: 'var(--juice-color-text-subtle)' }}>
        {day ? day.label : 'Hover a day.'}
      </div>
    </div>
  );
}

/** `onDayFocus` + `hideTooltip`, for showing the day's details somewhere else on the page. */
export const DetailOutside: Story = {
  args: { ariaLabel: '', days: [] },
  render: () => <WithDetail />,
};
