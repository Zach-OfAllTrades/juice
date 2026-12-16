import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Input } from '../../atoms/Input';
import { Text } from '../../atoms/Text';
import { OutlineEditor, type OutlineItem } from '../OutlineEditor';
import { Wizard, type WizardProps } from './Wizard';

const meta = {
  title: 'Organisms/Wizard',
  component: Wizard,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Wizard>;

export default meta;
type Story = StoryObj<typeof meta>;

const steps = [
  { id: 'details', title: 'Goal details' },
  { id: 'roadmap', title: 'Roadmap' },
  { id: 'tasks', title: 'Tasks and habits' },
];

// A goal-setup flow: the name is required before Next, and the roadmap
// step uses Enter itself, which the wizard leaves alone.
function GoalFlow(props: Partial<WizardProps>) {
  const [step, setStep] = useState('details');
  const [name, setName] = useState('');
  const [roadmap, setRoadmap] = useState<OutlineItem[]>([]);
  const [finished, setFinished] = useState(false);

  return (
    <div style={{ height: '100vh' }}>
      <Wizard
        steps={steps}
        step={step}
        onStepChange={setStep}
        canAdvance={step !== 'details' || name.trim() !== ''}
        onFinish={() => setFinished(true)}
        onExit={() => setStep('details')}
        status={name.trim() ? 'Draft saved' : undefined}
        finishLabel="Create goal"
        {...props}
      >
        {step === 'details' && (
          <div style={{ maxWidth: 480 }}>
            <Input
              label="What do you want to achieve?"
              helperText="Next stays disabled until this has a name."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        )}
        {step === 'roadmap' && (
          <div style={{ maxWidth: 560 }}>
            <OutlineEditor
              ariaLabel="Roadmap"
              value={roadmap}
              onChange={setRoadmap}
              maxDepth={2}
              placeholder={(depth) => (depth === 0 ? 'A milestone…' : 'A task for it…')}
            />
          </div>
        )}
        {step === 'tasks' && (
          <Text tone="muted">
            {finished ? 'Created.' : 'Add recurring habits here, then create the goal.'}
          </Text>
        )}
      </Wizard>
    </div>
  );
}

const args = {
  steps,
  step: 'details',
  onStepChange: () => {},
  onFinish: () => {},
  onExit: () => {},
  children: null,
};

/** Fill in a name to enable Next; the roadmap step is an OutlineEditor. */
export const Default: Story = {
  args,
  render: () => <GoalFlow />,
};

export const Dark: Story = {
  args,
  globals: { theme: 'dark' },
  render: () => <GoalFlow />,
};
