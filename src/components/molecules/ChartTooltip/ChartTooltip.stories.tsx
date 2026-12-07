import type { Meta, StoryObj } from '@storybook/react';
import { ChartTooltip } from './ChartTooltip';
import { useChartHover } from './useChartHover';

const meta = {
  title: 'Molecules/ChartTooltip',
  component: ChartTooltip,
  tags: ['autodocs'],
  // Stories wire up their own hover state in `render`; this only satisfies the required props.
  args: { hover: { item: null, x: 0, y: 0, bottom: 0, id: '' }, render: () => null },
} satisfies Meta<typeof ChartTooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

type Bar = { label: string; value: number };
const BARS: Bar[] = [
  { label: 'Mon', value: 42 },
  { label: 'Tue', value: 78 },
  { label: 'Wed', value: 55 },
  { label: 'Thu', value: 91 },
  { label: 'Fri', value: 63 },
  { label: 'Sat', value: 20 },
  { label: 'Sun', value: 34 },
];

function BarChart() {
  const { frameProps, bind, hover, isActive } = useChartHover<Bar>();
  return (
    <div {...frameProps} style={{ width: 420 }}>
      <svg
        viewBox="0 0 420 160"
        width="420"
        height="160"
        role="img"
        aria-label="Value by day"
        style={{ fontFamily: 'var(--juice-font-sans)' }}
      >
        <line x1="0" y1="140" x2="420" y2="140" stroke="var(--juice-chart-grid)" />
        {BARS.map((b, i) => {
          const h = b.value * 1.3;
          return (
            <g key={b.label}>
              <rect
                x={i * 60 + 14}
                y={140 - h}
                width={32}
                height={h}
                rx={4}
                fill="var(--juice-chart-cat-1)"
                fillOpacity={hover.item && !isActive(b) ? 0.45 : 1}
              />
              {/* Hit target is the full column, bigger than the bar itself */}
              <rect
                x={i * 60}
                y={0}
                width={60}
                height={140}
                fill="transparent"
                aria-label={`${b.label}: ${b.value}`}
                {...bind(b)}
              />
              <text
                x={i * 60 + 30}
                y={155}
                textAnchor="middle"
                fontSize="11"
                fill="var(--juice-color-text-subtle)"
              >
                {b.label}
              </text>
            </g>
          );
        })}
      </svg>
      <ChartTooltip
        hover={hover}
        render={(b) => (
          <>
            <strong>{b.label}</strong> · {b.value} tasks
          </>
        )}
      />
    </div>
  );
}

/** Hover or tab through the bars. The tooltip stays inside the chart and flips below tall bars. */
export const Bars: Story = {
  render: () => <BarChart />,
};

type Spot = { x: number; y: number };

function AreaChart() {
  const { frameProps, bind, hover } = useChartHover<Spot>({ anchor: 'pointer' });
  const area = { x: 0, y: 0 };
  return (
    <div {...frameProps} style={{ width: 420 }}>
      <svg viewBox="0 0 420 140" width="420" height="140" role="img" aria-label="Area">
        <path
          d="M0 120 C 80 40, 160 100, 240 50 S 380 30, 420 70 L 420 140 L 0 140 Z"
          fill="var(--juice-chart-cat-3)"
          fillOpacity={0.6}
          {...bind(area)}
        />
      </svg>
      <ChartTooltip hover={hover} render={() => 'Follows the pointer'} />
    </div>
  );
}

/** `anchor: 'pointer'` for large marks, where the mark's top edge isn't a useful anchor. */
export const FollowPointer: Story = {
  render: () => <AreaChart />,
};
