import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Badge } from '../../atoms/Badge';
import { Checkbox } from '../../atoms/Checkbox';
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

/** One level with a checkbox in front of each item, ticked items struck through. */
export const Checklist: Story = {
  args: {
    ariaLabel: 'Checklist',
    value: [
      { id: 'c1', text: 'Research the company and team' },
      { id: 'c2', text: 'Write 5 STAR stories' },
      { id: 'c3', text: 'Questions to ask them' },
      { id: 'c4', text: 'Mock interview' },
    ],
    onChange: () => {},
    maxDepth: 1,
    placeholder: () => 'Add a step…',
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    const [done, setDone] = useState<string[]>(['c1', 'c2']);
    return (
      <div style={{ width: 520, maxWidth: '100%' }}>
        <style>
          {
            '.story-done .juice-outline__input { text-decoration: line-through; color: var(--juice-color-text-muted); }'
          }
        </style>
        <OutlineEditor
          {...args}
          value={value}
          onChange={setValue}
          renderLeading={(item) => (
            <Checkbox
              aria-label={`Done: ${item.text}`}
              checked={done.includes(item.id)}
              onChange={() =>
                setDone((d) =>
                  d.includes(item.id) ? d.filter((x) => x !== item.id) : [...d, item.id]
                )
              }
            />
          )}
          rowClassName={(item) => (done.includes(item.id) ? 'story-done' : undefined)}
        />
      </div>
    );
  },
};

export const Dark: Story = {
  ...WithTrailingDates,
  globals: { theme: 'dark' },
};
