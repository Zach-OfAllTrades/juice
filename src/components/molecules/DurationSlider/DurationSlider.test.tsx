import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DurationSlider } from './DurationSlider';

function Controlled({ initial = null as number | null, onChange = (_: number | null) => {} }) {
  const [value, setValue] = useState(initial);
  return (
    <DurationSlider
      label="Estimate"
      value={value}
      onChange={(v) => {
        setValue(v);
        onChange(v);
      }}
    />
  );
}

// jsdom has no PointerEvent, so fireEvent.pointerDown would drop clientX and button.
if (typeof window.PointerEvent === 'undefined') {
  window.PointerEvent = MouseEvent as unknown as typeof PointerEvent;
}

describe('DurationSlider', () => {
  it('exposes a labelled slider with a spoken value', () => {
    render(<Controlled initial={90} />);
    const slider = screen.getByRole('slider', { name: 'Estimate' });
    expect(slider).toHaveAttribute('aria-valuenow', '90');
    expect(slider).toHaveAttribute('aria-valuetext', '1 hour 30 minutes');
    expect(screen.getByText('1h 30m')).toBeInTheDocument();
  });

  it('shows the placeholder when empty', () => {
    render(<Controlled />);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Not set');
    expect(screen.getByText('Not set')).toBeInTheDocument();
  });

  it('steps with the keyboard and clears with Delete', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled initial={55} onChange={onChange} />);
    screen.getByRole('slider').focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith(60);
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith(75);
    await user.keyboard('{PageUp}');
    expect(onChange).toHaveBeenLastCalledWith(120);
    await user.keyboard('{Delete}');
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('sets the value where the track is pressed, on the eased scale', () => {
    const onChange = vi.fn();
    const { container } = render(<Controlled onChange={onChange} />);
    const track = container.querySelector('.juice-duration__track') as HTMLElement;
    track.getBoundingClientRect = () => ({ left: 0, width: 400, top: 0, height: 28 }) as DOMRect;
    // 40% of the way along is the first hour.
    fireEvent.pointerDown(track, { clientX: 160, button: 0, pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith(60);
  });

  it('ignores input when disabled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DurationSlider label="Estimate" value={30} onChange={onChange} disabled />);
    screen.getByRole('slider').focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).not.toHaveBeenCalled();
  });
});
