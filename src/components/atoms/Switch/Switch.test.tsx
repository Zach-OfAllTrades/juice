import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Switch } from './Switch';

describe('Switch', () => {
  it('exposes the switch role and toggles on click', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Switch label="Dark mode" onChange={onChange} />);

    const control = screen.getByRole('switch', { name: /dark mode/i });
    expect(control).not.toBeChecked();

    await user.click(control);
    expect(control).toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('toggles with the space key', async () => {
    const user = userEvent.setup();
    render(<Switch aria-label="Notifications" />);

    const control = screen.getByRole('switch', { name: /notifications/i });
    control.focus();
    await user.keyboard(' ');
    expect(control).toBeChecked();
  });

  it('renders description text and both thumb icons', () => {
    render(
      <Switch
        label="Option"
        description="Extra details"
        checkedIcon={<span data-testid="on" />}
        uncheckedIcon={<span data-testid="off" />}
      />
    );
    expect(screen.getByText('Extra details')).toBeInTheDocument();
    expect(screen.getByTestId('on')).toBeInTheDocument();
    expect(screen.getByTestId('off')).toBeInTheDocument();
  });

  it('applies size and label position classes', () => {
    const { container } = render(<Switch label="Small" size="sm" labelPosition="left" />);
    expect(container.firstChild).toHaveClass(
      'juice-switch-wrapper--sm',
      'juice-switch-wrapper--label-left'
    );
  });

  it('disables input when disabled prop is provided', () => {
    render(<Switch label="Disabled option" disabled />);
    expect(screen.getByRole('switch')).toBeDisabled();
  });
});
