import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { type TimeRange, TimeRangeSlider } from './TimeRangeSlider';

// jsdom has no PointerEvent, so fireEvent.pointerDown would drop clientX and button.
if (typeof window.PointerEvent === 'undefined') {
  window.PointerEvent = MouseEvent as unknown as typeof PointerEvent;
}

const DAY = { start: 240, end: 1260 };

function Controlled({
  initial = { start: null, end: null } as TimeRange,
  onChange = (_: TimeRange) => {},
}) {
  const [value, setValue] = useState(initial);
  return (
    <TimeRangeSlider
      label="Planned"
      range={DAY}
      defaultStart={540}
      clearLabel="Clear"
      value={value}
      onChange={(v) => {
        setValue(v);
        onChange(v);
      }}
    />
  );
}

/** Gives a track a 1020px box, so 1px is one minute of the 04:00–21:00 day. */
function sized(container: HTMLElement, selector: string) {
  const el = container.querySelector(selector) as HTMLElement;
  el.getBoundingClientRect = () => ({ left: 0, width: 1020, top: 0, height: 40 }) as DOMRect;
  el.setPointerCapture = () => {};
  el.hasPointerCapture = () => true;
  return el;
}

describe('TimeRangeSlider', () => {
  it('sets the start on the first press and the end on the second', () => {
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    const strip = sized(container, '.juice-timerange__strip');

    fireEvent.pointerDown(strip, { clientX: 362, button: 0, pointerId: 1 }); // 10:02 → 10:00
    fireEvent.pointerUp(strip, { pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith({ start: 600, end: null });

    fireEvent.pointerDown(strip, { clientX: 390, button: 0, pointerId: 1 });
    fireEvent.pointerUp(strip, { pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith({ start: 600, end: 630 });
    expect(screen.getByText('10:00–10:30 · 30m')).toBeInTheDocument();
  });

  it('slides the start while the first press is held', () => {
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    const strip = sized(container, '.juice-timerange__strip');
    fireEvent.pointerDown(strip, { clientX: 360, button: 0, pointerId: 1 });
    fireEvent.pointerMove(strip, { clientX: 420, pointerId: 1 });
    fireEvent.pointerUp(strip, { pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith({ start: 660, end: null });
  });

  it('moves the whole range when the band is dragged on the strip', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Controlled initial={{ start: 600, end: 660 }} onChange={onChange} />
    );
    const strip = sized(container, '.juice-timerange__strip');
    fireEvent.pointerDown(strip, { clientX: 390, button: 0, pointerId: 1 }); // inside the band
    fireEvent.pointerMove(strip, { clientX: 450, pointerId: 1 });
    fireEvent.pointerUp(strip, { pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith({ start: 660, end: 720 });
  });

  it('swaps the ends when one handle is dragged past the other', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Controlled initial={{ start: 600, end: 660 }} onChange={onChange} />
    );
    const strip = sized(container, '.juice-timerange__strip');
    fireEvent.pointerDown(strip, { clientX: 425, button: 0, pointerId: 1 }); // nearest the end
    fireEvent.pointerMove(strip, { clientX: 300, pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith({ start: 540, end: 600 });
  });

  it('exposes both handles as sliders and moves them with the keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled initial={{ start: 600, end: 630 }} onChange={onChange} />);
    expect(screen.getByRole('group', { name: 'Planned' })).toBeInTheDocument();
    const start = screen.getByRole('slider', { name: 'Start' });
    expect(start).toHaveAttribute('aria-valuetext', '10:00');

    start.focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith({ start: 605, end: 630 });
    await user.keyboard('{End}');
    expect(onChange).toHaveBeenLastCalledWith({ start: 625, end: 630 });

    screen.getByRole('slider', { name: 'End' }).focus();
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(onChange).toHaveBeenLastCalledWith({ start: 625, end: 645 });
  });

  it('places a range from the keyboard when empty, and clears with Delete', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    expect(screen.queryByRole('slider', { name: 'End' })).not.toBeInTheDocument();
    screen.getByRole('slider', { name: 'Start' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith({ start: 540, end: null });
    screen.getByRole('slider', { name: 'End' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith({ start: 540, end: 570 });
    await user.keyboard('{Delete}');
    expect(onChange).toHaveBeenLastCalledWith({ start: null, end: null });
  });

  it('clears from the Clear button', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled initial={{ start: 600, end: 630 }} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenLastCalledWith({ start: null, end: null });
  });

  it('reads the end ticks inward so their text stays inside', () => {
    const { container } = render(<Controlled />);
    const strip = container.querySelectorAll(
      '.juice-timerange__ticks--strip .juice-timerange__tick'
    );
    expect(strip[0]).toHaveClass('juice-timerange__tick--first');
    expect(strip[0]).toHaveTextContent('04:00');
    expect(strip[strip.length - 1]).not.toHaveClass('juice-timerange__tick--last'); // 20:00, short of 21:00
  });
});
