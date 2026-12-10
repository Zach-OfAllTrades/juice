import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { type RingItem, RingTimeline } from './RingTimeline';

const item = (id: number, start: number, end: number, extra: Partial<RingItem<number>> = {}) => ({
  id,
  start,
  end,
  color: '#3987e5',
  label: `Task ${id}`,
  ...extra,
});

const base = { ariaLabel: 'Today', range: [360, 1320] as [number, number] };

describe('RingTimeline', () => {
  it('draws one labelled block per item inside the visual limit', () => {
    render(<RingTimeline {...base} items={[item(1, 540, 600), item(2, 600, 660)]} />);
    expect(screen.getByRole('group', { name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Task 1' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Task 2' })).toBeInTheDocument();
  });

  it('collects items past maxLanes into a +N badge', () => {
    const items = [1, 2, 3, 4, 5].map((id) => item(id, 540, 600));
    render(<RingTimeline {...base} items={items} maxLanes={3} />);
    expect(screen.queryByRole('img', { name: 'Task 4' })).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Task 5' })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: '2 more overlapping, 5 in total' })).toHaveTextContent(
      '+2'
    );
  });

  it('reports focus changes for blocks, track items and badges', () => {
    const onFocusChange = vi.fn();
    const items = [1, 2].map((id) => item(id, 540, 600));
    render(
      <RingTimeline
        {...base}
        items={items}
        maxLanes={1}
        track={[{ id: 9, start: 700, end: 800, color: '#c98500', label: 'Laundry' }]}
        onFocusChange={onFocusChange}
      />
    );
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Task 1' }));
    expect(onFocusChange).toHaveBeenLastCalledWith({ kind: 'item', id: 1 });
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Laundry' }));
    expect(onFocusChange).toHaveBeenLastCalledWith({ kind: 'track', id: 9 });
    fireEvent.focus(screen.getByRole('img', { name: /more overlapping/ }));
    expect(onFocusChange).toHaveBeenLastCalledWith({
      kind: 'overflow',
      ids: [1, 2],
      start: 540,
      end: 600,
    });
    fireEvent.blur(screen.getByRole('img', { name: /more overlapping/ }));
    expect(onFocusChange).toHaveBeenLastCalledWith(null);
  });

  it('does not repeat a focus report for the same element', () => {
    const onFocusChange = vi.fn();
    render(<RingTimeline {...base} items={[item(1, 540, 600)]} onFocusChange={onFocusChange} />);
    const block = screen.getByRole('img', { name: 'Task 1' });
    fireEvent.pointerEnter(block);
    fireEvent.focus(block);
    expect(onFocusChange).toHaveBeenCalledTimes(1);
  });

  it('makes track items buttons too when onItemClick is set', () => {
    const onItemClick = vi.fn();
    render(
      <RingTimeline
        {...base}
        items={[]}
        track={[{ id: 9, start: 700, end: 800, color: '#c98500', label: 'Laundry' }]}
        onItemClick={onItemClick}
      />
    );
    const track = screen.getByRole('button', { name: 'Laundry' });
    fireEvent.click(track);
    fireEvent.keyDown(track, { key: 'Enter' });
    expect(onItemClick).toHaveBeenCalledTimes(2);
    expect(onItemClick).toHaveBeenCalledWith(9);
  });

  it('makes blocks buttons when onItemClick is set', () => {
    const onItemClick = vi.fn();
    render(<RingTimeline {...base} items={[item(1, 540, 600)]} onItemClick={onItemClick} />);
    const block = screen.getByRole('button', { name: 'Task 1' });
    fireEvent.click(block);
    fireEvent.keyDown(block, { key: 'Enter' });
    fireEvent.keyDown(block, { key: ' ' });
    expect(onItemClick).toHaveBeenCalledTimes(3);
    expect(onItemClick).toHaveBeenCalledWith(1);
  });

  it('rings emphasised and highlighted blocks', () => {
    const { container } = render(
      <RingTimeline
        {...base}
        items={[item(1, 540, 600, { emphasis: true }), item(2, 700, 760), item(3, 800, 860)]}
        highlightedIds={[2]}
      />
    );
    expect(container.querySelectorAll('.juice-ring-block--ringed')).toHaveLength(2);
  });

  it('draws marks only where they apply', () => {
    const { container } = render(
      <RingTimeline
        {...base}
        items={[
          item(1, 540, 600, { mark: 'check' }),
          item(2, 700, 760, { variant: 'void', mark: 'strike' }),
        ]}
      />
    );
    expect(container.querySelectorAll('.juice-ring-check')).toHaveLength(1);
    expect(container.querySelectorAll('.juice-ring-strike')).toHaveLength(1);
  });

  it('only draws the hand when now is set', () => {
    const { container, rerender } = render(<RingTimeline {...base} items={[]} />);
    expect(container.querySelector('.juice-ring-hand')).toBeNull();
    rerender(<RingTimeline {...base} items={[]} now={840} />);
    expect(container.querySelector('.juice-ring-hand')).toHaveStyle({ transform: 'rotate(0deg)' });
  });

  it('renders center content and an optional tooltip', () => {
    render(
      <RingTimeline
        {...base}
        items={[item(1, 540, 600)]}
        center={<span>Nothing running</span>}
        renderTooltip={(f) => (f.kind === 'item' ? `Item ${f.id}` : null)}
      />
    );
    expect(screen.getByText('Nothing running')).toBeInTheDocument();
    fireEvent.pointerEnter(screen.getByRole('img', { name: 'Task 1' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Item 1');
  });
});
