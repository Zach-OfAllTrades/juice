import type { Meta, StoryObj } from '@storybook/react';
import { Mosaic, type MosaicGroup } from './Mosaic';

const DATA: [string, [string | null, number][]][] = [
  [
    'Work',
    [
      ['meetings', 420],
      ['sprint', 600],
      ['admin', 140],
      [null, 200],
    ],
  ],
  [
    'Coding',
    [
      ['app', 560],
      ['library', 300],
      [null, 120],
    ],
  ],
  [
    'Personal',
    [
      ['fitness', 360],
      ['reading', 120],
      [null, 90],
    ],
  ],
  [
    'Home',
    [
      ['meals', 240],
      ['cleaning', 180],
      ['lawn', 60],
      [null, 60],
    ],
  ],
  [
    'Family',
    [
      ['school', 240],
      ['bedtime', 210],
      ['activities', 150],
    ],
  ],
  [
    'Misc',
    [
      ['finances', 90],
      [null, 60],
    ],
  ],
];

const GROUPS: MosaicGroup[] = DATA.map(([label, tiles], i) => ({
  id: label,
  label,
  color: `var(--juice-chart-cat-${i + 1})`,
  tiles: tiles.map(([tag, value]) => ({
    id: tag ?? 'untagged',
    label: tag ?? 'untagged',
    value,
    muted: tag === null,
  })),
}));
const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);

const meta = {
  title: 'Organisms/Mosaic',
  component: Mosaic,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Mosaic>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Width is a category's share of time; height is a tag's share within it. Untagged time is muted. */
export const TimeByTag: Story = {
  args: { ariaLabel: 'Scheduled time by category, split by tag', groups: GROUPS, formatValue: dur },
  render: (args) => (
    <div style={{ width: 600 }}>
      <Mosaic {...args} />
    </div>
  ),
};
