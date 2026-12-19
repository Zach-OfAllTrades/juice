import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { ChipGroup } from '../../molecules/ChipGroup';
import { Chip } from './Chip';

const meta = {
  title: 'Atoms/Chip',
  component: Chip,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: ['sm', 'md'] },
    color: { control: 'color' },
    selected: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: 'Order printer ink', color: '#2f80ed' },
};

export const Clickable: Story = {
  args: { children: 'Order printer ink', color: '#2f80ed', onClick: () => {} },
};

export const Sizes: Story = {
  args: { children: 'Chip' },
  render: () => (
    <ChipGroup label="Sizes">
      <Chip size="sm" color="#eb5757">
        Small
      </Chip>
      <Chip size="md" color="#eb5757">
        Medium
      </Chip>
    </ChipGroup>
  ),
};

function FilterChips() {
  const [on, setOn] = useState<string[]>(['Work']);
  const toggle = (name: string) =>
    setOn((current) =>
      current.includes(name) ? current.filter((n) => n !== name) : [...current, name]
    );
  return (
    <ChipGroup label="Categories">
      {['Work', 'Home', 'Kids', 'Personal'].map((name) => (
        <Chip key={name} selected={on.includes(name)} onClick={() => toggle(name)}>
          {name}
        </Chip>
      ))}
    </ChipGroup>
  );
}

export const Filters: Story = {
  args: { children: 'Chip' },
  render: () => <FilterChips />,
};

function RemovableChips() {
  const [tags, setTags] = useState(['home', 'errand', 'phone call', 'waiting on someone']);
  return (
    <ChipGroup label="Tags">
      {tags.map((tag) => (
        <Chip key={tag} size="sm" onRemove={() => setTags((t) => t.filter((x) => x !== tag))}>
          {tag}
        </Chip>
      ))}
    </ChipGroup>
  );
}

export const Removable: Story = {
  args: { children: 'Chip' },
  render: () => <RemovableChips />,
};

const TASKS = [
  ['Email the landlord about the lease', '#27ae60'],
  ['Order printer ink', '#f2c94c'],
  ['Sketch onboarding flow for the new app', '#eb5757'],
  ['Renew passport', '#27ae60'],
  ['Book flights for spring break', '#bb6bd9'],
  ['Return library books', '#bb6bd9'],
  ['Write thank-you notes', '#2f80ed'],
] as const;

export const ScrollingRow: Story = {
  args: { children: 'Chip' },
  render: () => (
    <div style={{ maxWidth: 480 }}>
      <ChipGroup overflow="scroll" label="Tasks with no time yet">
        {TASKS.map(([title, color]) => (
          <Chip key={title} color={color} maxWidth="14rem" onClick={() => {}}>
            {title}
          </Chip>
        ))}
      </ChipGroup>
    </div>
  ),
};

export const Wrapping: Story = {
  args: { children: 'Chip' },
  render: () => (
    <div style={{ maxWidth: 480 }}>
      <ChipGroup label="Tasks">
        {TASKS.map(([title, color]) => (
          <Chip key={title} color={color} maxWidth="14rem">
            {title}
          </Chip>
        ))}
      </ChipGroup>
    </div>
  ),
};

export const Disabled: Story = {
  args: { children: 'home', disabled: true, onClick: () => {}, onRemove: () => {} },
};
