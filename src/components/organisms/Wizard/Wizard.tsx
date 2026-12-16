import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../../atoms/Button';
import { Heading } from '../../atoms/Heading';
import { ButtonGroup } from '../../molecules/ButtonGroup';
import { ProgressBar } from '../../molecules/ProgressBar';
import './Wizard.css';

export interface WizardStep {
  id: string;
  title: string;
}

export interface WizardProps {
  /** The steps, in order */
  steps: WizardStep[];
  /** Id of the current step (controlled) */
  step: string;
  /** Called with the step Back or Next moves to */
  onStepChange: (id: string) => void;
  /** Whether the current step lets the user go on; disables Next / Finish when false (default: true) */
  canAdvance?: boolean;
  /** Called by Finish on the last step */
  onFinish: () => void;
  /** Called by Cancel */
  onExit: () => void;
  /** Shown beside the actions, e.g. "Draft saved" */
  status?: ReactNode;
  /** Label for the last step's button (default: "Finish") */
  finishLabel?: string;
  /** Content of the current step */
  children: ReactNode;
  className?: string;
}

type Direction = 'forward' | 'back';

/**
 * Wizard — a full-page, step-by-step flow: progress on top, the current
 * step in the middle, Back / Next / Finish at the bottom.
 *
 * Juice owns the frame, the progress and the transition between steps; the
 * app owns each step's content, validation and saving. Next never fires on
 * Enter, so steps can use Enter in their own inputs.
 *
 * @example
 * ```tsx
 * <Wizard steps={steps} step={step} onStepChange={setStep} onFinish={create} onExit={close}>
 *   {step === 'details' && <DetailsStep />}
 * </Wizard>
 * ```
 */
export function Wizard({
  steps,
  step,
  onStepChange,
  canAdvance = true,
  onFinish,
  onExit,
  status,
  finishLabel = 'Finish',
  children,
  className = '',
}: WizardProps) {
  const index = Math.max(
    0,
    steps.findIndex((s) => s.id === step)
  );
  const current = steps[index];
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;

  // Which way the last step change went, so the new step slides in from
  // the matching side. Null until the first change: no slide on mount.
  const [shownIndex, setShownIndex] = useState(index);
  const [direction, setDirection] = useState<Direction | null>(null);
  if (shownIndex !== index) {
    setShownIndex(index);
    setDirection(index > shownIndex ? 'forward' : 'back');
  }

  // Move focus to the new step's heading so screen readers announce it.
  // Not on mount: the page that opens the wizard decides initial focus.
  // (Heading doesn't forward refs, so it's found through the section.)
  const section = useRef<HTMLElement>(null);
  const focusedStep = useRef(step);
  useLayoutEffect(() => {
    if (focusedStep.current === step) return;
    focusedStep.current = step;
    section.current?.querySelector<HTMLElement>('.juice-wizard__title')?.focus();
  }, [step]);

  return (
    <div className={['juice-wizard', className].filter(Boolean).join(' ')}>
      <div className="juice-wizard__progress">
        <ProgressBar
          label={`Step ${index + 1} of ${steps.length} · ${current.title}`}
          value={index + 1}
          max={steps.length}
        />
      </div>

      <section
        key={current.id}
        ref={section}
        className={['juice-wizard__step', direction && `juice-wizard__step--${direction}`]
          .filter(Boolean)
          .join(' ')}
        aria-labelledby={`juice-wizard-${current.id}`}
      >
        <Heading
          id={`juice-wizard-${current.id}`}
          level={2}
          tabIndex={-1}
          className="juice-wizard__title"
        >
          {current.title}
        </Heading>
        {children}
      </section>

      <div className="juice-wizard__footer">
        <Button variant="ghost" onClick={onExit}>
          Cancel
        </Button>
        <div className="juice-wizard__actions">
          {/* Always rendered, so a status set later is announced. */}
          <output className="juice-wizard__status">
            {status}
          </output>
          <ButtonGroup label="Step navigation">
            {!isFirst && (
              <Button variant="secondary" onClick={() => onStepChange(steps[index - 1].id)}>
                Back
              </Button>
            )}
            <Button
              disabled={!canAdvance}
              onClick={() => (isLast ? onFinish() : onStepChange(steps[index + 1].id))}
            >
              {isLast ? finishLabel : 'Next'}
            </Button>
          </ButtonGroup>
        </div>
      </div>
    </div>
  );
}
