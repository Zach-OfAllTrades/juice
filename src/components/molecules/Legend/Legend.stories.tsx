import type { Meta, StoryObj } from '@storybook/react';
import { Legend } from './Legend';

const CATS = [
  'var(--juice-chart-cat-1)',
  'var(--juice-chart-cat-2)',
  'var(--juice-chart-cat-3)',
  'var(--juice-chart-cat-4)',
];

const meta = {
  title: 'Molecules/Legend',
  component: Legend,
  tags: ['autodocs'],
  argTypes: {
    layout: { control: 'radio', options: ['inline', 'stacked'] },
    collapsible: { control: 'boolean' },
  },
} satisfies Meta<typeof Legend>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Series: Story = {
  args: {
    entries: [
      { label: 'Design', color: CATS[0] },
      { label: 'Build', color: CATS[1] },
      { label: 'Test', color: CATS[2] },
      { label: 'Ship', color: CATS[3] },
    ],
  },
};

/** Every mark style, drawn in the colors it appears in. */
export const MarkStyles: Story = {
  args: {
    layout: 'stacked',
    entries: [
      {
        label: 'Solid',
        color: CATS,
        variant: 'solid',
        mark: 'check',
        hint: 'Several colors become stripes',
      },
      { label: 'Faint', color: CATS, variant: 'faint' },
      { label: 'Outline', color: CATS[0], variant: 'outline' },
      { label: 'Hatched', color: CATS, variant: 'hatched' },
      { label: 'Void', variant: 'void', mark: 'strike' },
      { label: 'Dashed', color: CATS[2], variant: 'dashed' },
      { label: 'Line', color: 'var(--juice-color-text)', variant: 'line' },
      { label: 'Dot', color: CATS[1], variant: 'dot' },
    ],
  },
  render: (args) => (
    <div style={{ width: 280 }}>
      <Legend {...args} />
    </div>
  ),
};

/** Collapses behind its title with an animated height change. */
export const Collapsible: Story = {
  args: {
    title: 'Key',
    collapsible: true,
    layout: 'stacked',
    entries: [
      { label: 'Done', color: CATS, mark: 'check' },
      {
        label: 'In progress',
        color: CATS,
        variant: 'outline',
        hint: 'Lifted, with a bright outline',
      },
      { label: 'Planned', color: CATS, variant: 'faint' },
      { label: 'Missed', color: CATS, variant: 'hatched' },
      { label: "Won't do", variant: 'void', mark: 'strike' },
    ],
    children: 'Hover a block to inspect it.',
  },
  render: (args) => (
    <div style={{ width: 280 }}>
      <Legend {...args} />
    </div>
  ),
};
