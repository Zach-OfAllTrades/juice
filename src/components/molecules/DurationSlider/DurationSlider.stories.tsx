import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { DurationSlider } from './DurationSlider';

const meta = {
  title: 'Molecules/DurationSlider',
  component: DurationSlider,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  args: { label: 'Estimate', value: null, onChange: () => {} },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 400 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DurationSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

function Interactive(args: Story['args']) {
  const [value, setValue] = useState<number | null>(args?.value ?? null);
  return (
    <DurationSlider {...args} label={args?.label ?? 'Estimate'} value={value} onChange={setValue} />
  );
}

/** Nothing set yet: click anywhere on the track, or focus the thumb and press an arrow key. */
export const Empty: Story = { render: (args) => <Interactive {...args} /> };

/** Short values get room: 10 minutes sits well clear of 0. */
export const TenMinutes: Story = {
  args: { value: 10 },
  render: (args) => <Interactive {...args} />,
};

export const HourAndAHalf: Story = {
  args: { value: 90 },
  render: (args) => <Interactive {...args} />,
};

export const TwelveHours: Story = {
  args: { value: 720 },
  render: (args) => <Interactive {...args} />,
};

/** The same range spaced evenly, for comparison. */
export const Linear: Story = {
  args: { value: 90, scale: 'linear', ticks: [0, 120, 240, 360, 480, 600, 720] },
  render: (args) => <Interactive {...args} />,
};

export const Disabled: Story = { args: { value: 45, disabled: true } };
