import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { OutlineEditor, type OutlineEditorProps, type OutlineItem } from './OutlineEditor';

let ids = 0;
const createId = () => `new-${++ids}`;

function Harness({
  initial,
  onValue,
  ...props
}: { initial: OutlineItem[]; onValue?: (v: OutlineItem[]) => void } & Partial<OutlineEditorProps>) {
  const [value, setValue] = useState(initial);
  return (
    <OutlineEditor
      ariaLabel="Plan"
      value={value}
      onChange={(next) => {
        setValue(next);
        onValue?.(next);
      }}
      createId={createId}
      {...props}
    />
  );
}

function setup(initial: OutlineItem[], props: Partial<OutlineEditorProps> = {}) {
  const result: { value: OutlineItem[] } = { value: initial };
  const onValue = (v: OutlineItem[]) => {
    result.value = v;
  };
  render(<Harness initial={initial} onValue={onValue} {...props} />);
  return {
    user: userEvent.setup(),
    result,
    inputs: () => screen.getAllByRole('textbox') as HTMLInputElement[],
  };
}

// Text with nesting, e.g. "A > B" for B under A, for compact assertions.
function shape(items: OutlineItem[], prefix = ''): string[] {
  return items.flatMap((i) => [prefix + i.text, ...shape(i.children ?? [], `${prefix}  `)]);
}

const flat: OutlineItem[] = [
  { id: 'a', text: 'Alpha' },
  { id: 'b', text: 'Bravo' },
  { id: 'c', text: 'Charlie' },
];

describe('OutlineEditor', () => {
  it('shows one empty row with the depth-0 placeholder when empty', async () => {
    const { user, result, inputs } = setup([], { placeholder: (d, i) => `depth ${d} #${i}` });
    expect(inputs()).toHaveLength(1);
    expect(inputs()[0]).toHaveAttribute('placeholder', 'depth 0 #0');
    await user.type(inputs()[0], 'First');
    expect(shape(result.value)).toEqual(['First']);
    expect(inputs()[0]).toHaveFocus();
  });

  it('Enter adds an item after this one and focuses it', async () => {
    const { user, result, inputs } = setup(flat);
    await user.click(inputs()[0]);
    await user.keyboard('{End}{Enter}Ann');
    expect(shape(result.value)).toEqual(['Alpha', 'Ann', 'Bravo', 'Charlie']);
    expect(inputs()[1]).toHaveFocus();
  });

  it('Enter splits the text at the caret', async () => {
    const { user, result, inputs } = setup([{ id: 'a', text: 'Write STAR stories' }]);
    await user.click(inputs()[0]);
    inputs()[0].setSelectionRange(6, 6);
    await user.keyboard('{Enter}');
    expect(shape(result.value)).toEqual(['Write ', 'STAR stories']);
    expect(inputs()[1]).toHaveFocus();
  });

  it('Enter on an item with children adds its first child', async () => {
    const { user, result, inputs } = setup([
      { id: 'a', text: 'Alpha', children: [{ id: 'x', text: 'X' }] },
    ]);
    await user.click(inputs()[0]);
    await user.keyboard('{End}{Enter}New');
    expect(shape(result.value)).toEqual(['Alpha', '  New', '  X']);
  });

  it('Tab nests under the item above, with its children', async () => {
    const { user, result, inputs } = setup([
      { id: 'a', text: 'Alpha' },
      { id: 'b', text: 'Bravo', children: [{ id: 'x', text: 'X' }] },
    ]);
    await user.click(inputs()[1]);
    await user.keyboard('{Tab}');
    expect(shape(result.value)).toEqual(['Alpha', '  Bravo', '    X']);
    expect(inputs()[1]).toHaveFocus();
  });

  it('Tab does nothing on the first item and lets focus move on', async () => {
    const { user, result, inputs } = setup(flat);
    await user.click(inputs()[0]);
    await user.keyboard('{Tab}');
    expect(shape(result.value)).toEqual(['Alpha', 'Bravo', 'Charlie']);
    expect(inputs()[0]).not.toHaveFocus();
  });

  it('Tab stops at maxDepth', async () => {
    const { user, result, inputs } = setup(flat, { maxDepth: 2 });
    await user.click(inputs()[1]);
    await user.keyboard('{Tab}');
    await user.click(inputs()[2]);
    await user.keyboard('{Tab}{Tab}');
    expect(shape(result.value)).toEqual(['Alpha', '  Bravo', '  Charlie']);
  });

  it('Tab refuses to push a nested child past maxDepth', async () => {
    const { user, result, inputs } = setup(
      [
        { id: 'a', text: 'Alpha' },
        { id: 'b', text: 'Bravo', children: [{ id: 'x', text: 'X' }] },
      ],
      { maxDepth: 2 }
    );
    await user.click(inputs()[1]);
    await user.keyboard('{Tab}');
    expect(shape(result.value)).toEqual(['Alpha', 'Bravo', '  X']);
  });

  it('Shift+Tab moves out a level, leaving later siblings with the old parent', async () => {
    const { user, result, inputs } = setup([
      {
        id: 'a',
        text: 'Alpha',
        children: [
          { id: 'x', text: 'X' },
          { id: 'y', text: 'Y' },
        ],
      },
    ]);
    await user.click(inputs()[1]);
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(shape(result.value)).toEqual(['Alpha', '  Y', 'X']);
    expect(inputs()[2]).toHaveFocus();
  });

  it('Backspace on an empty item removes it and focuses the end of the previous one', async () => {
    const { user, result, inputs } = setup([...flat.slice(0, 2), { id: 'e', text: '' }]);
    await user.click(inputs()[2]);
    await user.keyboard('{Backspace}');
    expect(shape(result.value)).toEqual(['Alpha', 'Bravo']);
    expect(inputs()[1]).toHaveFocus();
    expect(inputs()[1].selectionStart).toBe(5);
  });

  it('Backspace keeps an empty item that has children', async () => {
    const { user, result, inputs } = setup([
      { id: 'a', text: '', children: [{ id: 'x', text: 'X' }] },
    ]);
    await user.click(inputs()[0]);
    await user.keyboard('{Backspace}');
    expect(shape(result.value)).toEqual(['', '  X']);
  });

  it('arrow keys move focus between items', async () => {
    const { user, inputs } = setup(flat);
    await user.click(inputs()[0]);
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(inputs()[2]).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(inputs()[1]).toHaveFocus();
  });

  it('Alt+arrows move an item with its children past its siblings', async () => {
    const { user, result, inputs } = setup([
      { id: 'a', text: 'Alpha', children: [{ id: 'x', text: 'X' }] },
      { id: 'b', text: 'Bravo' },
    ]);
    await user.click(inputs()[0]);
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(shape(result.value)).toEqual(['Bravo', 'Alpha', '  X']);
    expect(inputs()[1]).toHaveFocus();
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
    expect(shape(result.value)).toEqual(['Alpha', '  X', 'Bravo']);
  });

  it('exposes each row level and renders the trailing slot', () => {
    setup([{ id: 'a', text: 'Alpha', children: [{ id: 'x', text: 'X' }] }], {
      renderTrailing: (item, depth) => `${item.id}@${depth}`,
    });
    const rows = screen.getAllByRole('listitem');
    expect(rows.map((r) => r.getAttribute('aria-level'))).toEqual(['1', '2']);
    expect(screen.getByText('x@1')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox')[1]).toHaveAccessibleName('Level 2');
  });

  it('renders the leading slot in place of the marker, with a row class', () => {
    const { container } = render(
      <OutlineEditor
        ariaLabel="Checklist"
        value={[
          { id: 'a', text: 'Alpha' },
          { id: 'b', text: 'Bravo' },
        ]}
        onChange={() => {}}
        maxDepth={1}
        renderLeading={(item) => <input type="checkbox" aria-label={`Done: ${item.text}`} />}
        rowClassName={(item) => (item.id === 'a' ? 'is-done' : undefined)}
      />
    );
    expect(screen.getByRole('checkbox', { name: 'Done: Alpha' })).toBeInTheDocument();
    expect(container.querySelector('.juice-outline__marker')).not.toBeInTheDocument();
    const rows = screen.getAllByRole('listitem');
    expect(rows[0]).toHaveClass('is-done');
    expect(rows[1]).not.toHaveClass('is-done');
  });

  it('describes a one-level list without nesting', () => {
    render(
      <OutlineEditor
        ariaLabel="Checklist"
        value={[{ id: 'a', text: 'Alpha' }]}
        onChange={() => {}}
        maxDepth={1}
      />
    );
    expect(screen.getByRole('textbox')).toHaveAccessibleName('Item 1');
    expect(screen.getByRole('list')).toHaveAccessibleDescription(
      'Enter adds an item. Alt with the arrow keys moves it.'
    );
  });
});
