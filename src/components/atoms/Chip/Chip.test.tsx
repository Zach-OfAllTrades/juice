import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Chip } from './Chip';

describe('Chip', () => {
  it('renders a static label with no buttons', () => {
    render(<Chip>Home</Chip>);
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('becomes a button with onClick', () => {
    const onClick = vi.fn();
    render(<Chip onClick={onClick}>Order ink</Chip>);
    fireEvent.click(screen.getByRole('button', { name: 'Order ink' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('reports selected as aria-pressed on a clickable chip', () => {
    render(
      <Chip selected onClick={() => {}}>
        Done
      </Chip>
    );
    expect(screen.getByRole('button', { name: 'Done' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('adds a separate remove button named after the label', () => {
    const onClick = vi.fn();
    const onRemove = vi.fn();
    render(
      <Chip onClick={onClick} onRemove={onRemove}>
        home
      </Chip>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove home' }));
    expect(onRemove).toHaveBeenCalledOnce();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('uses removeLabel when given', () => {
    render(
      <Chip onRemove={() => {}} removeLabel="Remove the home tag">
        <strong>home</strong>
      </Chip>
    );
    expect(screen.getByRole('button', { name: 'Remove the home tag' })).toBeInTheDocument();
  });

  it('shows a color dot, or the icon in its place', () => {
    const { container, rerender } = render(<Chip color="rgb(255, 0, 0)">Work</Chip>);
    expect(container.querySelector('.juice-chip__dot')).toHaveStyle({
      background: 'rgb(255, 0, 0)',
    });

    rerender(
      <Chip color="rgb(255, 0, 0)" icon={<svg data-testid="icon" />}>
        Work
      </Chip>
    );
    expect(container.querySelector('.juice-chip__dot')).not.toBeInTheDocument();
    expect(screen.getByTestId('icon')).toBeInTheDocument();
  });

  it('disables both buttons', () => {
    render(
      <Chip disabled onClick={() => {}} onRemove={() => {}}>
        home
      </Chip>
    );
    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
  });

  it('applies maxWidth', () => {
    const { container } = render(<Chip maxWidth="10rem">A long title</Chip>);
    expect(container.firstChild).toHaveStyle({ maxWidth: '10rem' });
  });
});
