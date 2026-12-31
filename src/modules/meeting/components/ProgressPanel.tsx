import type { MeetingView } from '@/api/schema';
import { cn } from '@/lib/cn';
import { Panel, PanelTitle } from '@/modules/_common/components/Panel';
import { Hint } from '@/modules/_common/components/Text';

import { STEPS } from '../consts/steps';
import { currentStep, issuesOf } from '../utils/view';

export function ProgressPanel({ view }: { view: MeetingView }) {
  const now = currentStep(view);
  const issues = issuesOf(view);
  const files = view.materials.map((m) => `${m.name} (${m.length.toLocaleString('ko')}자)`);
  return (
    <Panel>
      <PanelTitle>
        <span title={view.topic} className="line-clamp-4 whitespace-pre-wrap">
          {view.topic}
        </span>
      </PanelTitle>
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
      {issues.length > 0 && (
        <>
          <h3 className="mt-5 mb-2 text-sm font-bold">쟁점</h3>
          <ol className="grid list-decimal gap-3 pl-5 text-sm">
            {issues.map(({ issue, settled }, index) => (
              <li key={index}>
                {issue}
                {settled !== null && <Hint className="mt-0.5">{settled}</Hint>}
              </li>
            ))}
          </ol>
        </>
      )}
    </Panel>
  );
}
