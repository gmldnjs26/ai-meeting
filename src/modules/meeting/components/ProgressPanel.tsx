import type { MeetingView } from '@/api/schema';
import { cn } from '@/lib/cn';
import { Panel, PanelTitle } from '@/modules/_common/components/Panel';
import { Hint } from '@/modules/_common/components/Text';

import { STEPS } from '../consts/steps';
import { currentStep } from '../utils/view';

export function ProgressPanel({ view }: { view: MeetingView }) {
  const now = currentStep(view);
  const files = view.materials.map((m) => `${m.name} (${m.length.toLocaleString('ko')}자)`);
  return (
    <Panel>
      <PanelTitle>{view.topic}</PanelTitle>
      {files.length > 0 && <Hint>자료: {files.join(', ')}</Hint>}
      <ol className="mt-4 grid gap-2">
        {STEPS.map((step, index) => (
          <li
            key={step.id}
            aria-current={index === now ? 'step' : undefined}
            className={cn(
              'flex gap-2.5 text-label-secondary',
              index === now && 'font-bold text-label',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'w-4 shrink-0 text-center',
                index < now && 'text-positive',
                index === now && 'text-accent',
              )}
            >
              {index < now ? '✓' : index === now ? '●' : '○'}
            </span>
            {step.label}
          </li>
        ))}
      </ol>
    </Panel>
  );
}
