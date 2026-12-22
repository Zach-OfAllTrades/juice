import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { type TimeRange, TimeRangeSlider } from './TimeRangeSlider';

const DAY = { start: 240, end: 1260 }; // 04:00–21:00

const meta = {
  title: 'Organisms/TimeRangeSlider',
  component: TimeRangeSlider,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  args: {
    label: 'Planned',
    range: DAY,
    value: { start: null, end: null },
    onChange: () => {},
    clearLabel: 'Clear',
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 400 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TimeRangeSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

function Interactive(args: Story['args']) {
  const [value, setValue] = useState<TimeRange>(args?.value ?? { start: null, end: null });
  return (
    <TimeRangeSlider {...args} label={args?.label ?? 'Planned'} value={value} onChange={setValue} />
  );
}

/** Nothing set: press to place the start (hold and slide to adjust), then again for the end. */
export const Empty: Story = { render: (args) => <Interactive {...args} /> };

/** Only the start is placed; the next press sets the end. */
export const StartOnly: Story = {
  args: { value: { start: 600, end: null } },
  render: (args) => <Interactive {...args} />,
};

/** The lens zooms to about an hour, so a 5-minute block is still easy to read and adjust. */
export const FiveMinutes: Story = {
  args: { value: { start: 610, end: 615 } },
  render: (args) => <Interactive {...args} />,
};

export const EightHours: Story = {
  args: { value: { start: 540, end: 1020 } },
  render: (args) => <Interactive {...args} />,
};

/** Near the end of the day, the lens shifts left instead of running past it. */
export const NearDayEnd: Story = {
  args: { value: { start: 1230, end: 1260 } },
  render: (args) => <Interactive {...args} />,
};

export const Disabled: Story = { args: { value: { start: 600, end: 690 }, disabled: true } };
