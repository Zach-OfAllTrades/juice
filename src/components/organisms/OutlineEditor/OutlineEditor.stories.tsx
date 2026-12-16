import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Badge } from '../../atoms/Badge';
import { OutlineEditor, type OutlineEditorProps, type OutlineItem } from './OutlineEditor';

const meta = {
  title: 'Organisms/OutlineEditor',
  component: OutlineEditor,
  tags: ['autodocs'],
} satisfies Meta<typeof OutlineEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

const roadmap: OutlineItem[] = [
  {
    id: 'm1',
    text: 'Finish portfolio',
    children: [
      { id: 't1', text: 'Polish the case studies' },
      { id: 't2', text: 'Record a demo video' },
    ],
  },
  {
    id: 'm2',
    text: 'Interview prep',
    children: [{ id: 't3', text: 'Write STAR stories' }],
  },
  { id: 'm3', text: 'Start interviewing' },
];

// Stories render it controlled, the way an app would.
function Controlled({ value: initial, ...props }: OutlineEditorProps) {
  const [value, setValue] = useState(initial);
  return (
    <div style={{ maxWidth: 520 }}>
      <OutlineEditor {...props} value={value} onChange={setValue} />
    </div>
  );
}

const roadmapPlaceholder = (depth: number, index: number) =>
  depth === 0
    ? index === 0
      ? 'First milestone…'
      : 'Next milestone…'
    : 'A task for this milestone…';

// Spaces top-level items two weeks apart, like a roadmap would.
function DateChip({
  item,
  depth,
  value,
}: { item: OutlineItem; depth: number; value: OutlineItem[] }) {
  if (depth !== 0) return null;
  const position = value.findIndex((m) => m.id === item.id);
  const date = new Date(2027, 0, 4 + 14 * (position + 1));
  return <Badge>{date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Badge>;
}

export const Default: Story = {
  args: { ariaLabel: 'Roadmap', value: roadmap, onChange: () => {} },
  render: (args) => <Controlled {...args} />,
};

export const Empty: Story = {
  args: {
    ariaLabel: 'Roadmap',
    value: [],
    onChange: () => {},
    maxDepth: 2,
    placeholder: roadmapPlaceholder,
  },
  render: (args) => <Controlled {...args} />,
};

/** Two levels (milestones and their tasks) with a date chip on each milestone. */
export const WithTrailingDates: Story = {
  args: {
    ariaLabel: 'Roadmap',
    value: roadmap,
    onChange: () => {},
    maxDepth: 2,
    placeholder: roadmapPlaceholder,
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <div style={{ maxWidth: 520 }}>
        <OutlineEditor
          {...args}
          value={value}
          onChange={setValue}
          renderTrailing={(item, depth) => <DateChip item={item} depth={depth} value={value} />}
        />
      </div>
    );
  },
};

export const Dark: Story = {
  ...WithTrailingDates,
  globals: { theme: 'dark' },
};
