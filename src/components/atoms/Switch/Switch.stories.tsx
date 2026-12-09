import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Switch } from './Switch';

const meta = {
  title: 'Atoms/Switch',
  component: Switch,
  tags: ['autodocs'],
  argTypes: {
    labelPosition: { control: 'select', options: ['right', 'left'] },
    size: { control: 'select', options: ['md', 'sm'] },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: 'Email notifications',
    defaultChecked: true,
  },
};

export const WithDescription: Story = {
  args: {
    label: 'Auto-save drafts',
    description: 'Saves every change as you type.',
  },
};

export const Sizes: Story = {
  args: {},
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <Switch label="Medium (default)" defaultChecked />
      <Switch label="Small" size="sm" defaultChecked />
    </div>
  ),
};

const sun = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const moon = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

/** Icons in the thumb show the current state, e.g. a theme toggle. */
export const WithIcons: Story = {
  args: {},
  render: () => {
    const [dark, setDark] = useState(false);
    return (
      <Switch
        aria-label="Dark mode"
        checked={dark}
        onChange={(e) => setDark(e.target.checked)}
        checkedIcon={moon}
        uncheckedIcon={sun}
      />
    );
  },
};

export const Disabled: Story = {
  args: {
    label: 'Unavailable on this plan',
    disabled: true,
  },
};
