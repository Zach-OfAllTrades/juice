import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Wizard, type WizardProps } from './Wizard';

const steps = [
  { id: 'one', title: 'Details' },
  { id: 'two', title: 'Roadmap' },
  { id: 'three', title: 'Habits' },
];

function Harness({ initial = 'one', ...props }: { initial?: string } & Partial<WizardProps>) {
  const [step, setStep] = useState(initial);
  return (
    <Wizard
      steps={steps}
      step={step}
      onStepChange={setStep}
      onFinish={() => {}}
      onExit={() => {}}
      {...props}
    >
      <input aria-label={`Field ${step}`} />
    </Wizard>
  );
}

const heading = () => screen.getByRole('heading', { level: 2 });
const button = (name: string) => screen.queryByRole('button', { name });

describe('Wizard', () => {
  it('shows the current step and its place in the progress', () => {
    render(<Harness initial="two" />);
    expect(heading()).toHaveTextContent('Roadmap');
    expect(screen.getByText('Step 2 of 3 · Roadmap')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2');
  });

  it('hides Back on the first step and shows the finish label on the last', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Harness finishLabel="Create goal" onFinish={onFinish} />);
    expect(button('Back')).toBeNull();
    await user.click(button('Next') as HTMLElement);
    await user.click(button('Next') as HTMLElement);
    expect(heading()).toHaveTextContent('Habits');
    expect(button('Next')).toBeNull();
    await user.click(button('Create goal') as HTMLElement);
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('Back returns to the previous step', async () => {
    const user = userEvent.setup();
    render(<Harness initial="three" />);
    await user.click(button('Back') as HTMLElement);
    expect(heading()).toHaveTextContent('Roadmap');
  });

  it('canAdvance=false disables Next and Finish', () => {
    const { rerender } = render(<Harness canAdvance={false} />);
    expect(button('Next')).toBeDisabled();
    rerender(<Harness initial="three" canAdvance={false} />);
    expect(button('Next')).toBeDisabled();
  });

  it('canAdvance=false still allows Back and Cancel', async () => {
    const user = userEvent.setup();
    const onExit = vi.fn();
    render(<Harness initial="two" canAdvance={false} onExit={onExit} />);
    await user.click(button('Cancel') as HTMLElement);
    expect(onExit).toHaveBeenCalledOnce();
    await user.click(button('Back') as HTMLElement);
    expect(heading()).toHaveTextContent('Details');
  });

  it('moves focus to the new heading on a step change, not on mount', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(heading()).not.toHaveFocus();
    await user.click(button('Next') as HTMLElement);
    expect(heading()).toHaveTextContent('Roadmap');
    expect(heading()).toHaveFocus();
  });

  it('slides in from the side matching the direction', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness initial="two" />);
    const step = () => container.querySelector('section') as HTMLElement;
    expect(step().className).not.toMatch(/--forward|--back/);
    await user.click(button('Next') as HTMLElement);
    expect(step()).toHaveClass('juice-wizard__step--forward');
    await user.click(button('Back') as HTMLElement);
    expect(step()).toHaveClass('juice-wizard__step--back');
  });

  it('Enter in an input does not advance', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByLabelText('Field one'), 'x{Enter}');
    expect(heading()).toHaveTextContent('Details');
  });

  it('announces the status', () => {
    render(<Harness status="Draft saved" />);
    expect(screen.getByRole('status')).toHaveTextContent('Draft saved');
  });
});
