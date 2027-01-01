'use client';

import { useState } from 'react';

import type { MeetingView } from '@/api/schema';
import { cn } from '@/lib/cn';
import { Panel, PanelTitle } from '@/modules/_common/components/Panel';
import { Hint } from '@/modules/_common/components/Text';

import { currentStep, issuesOf, type IssueState, stepsOf } from '../utils/view';

const ISSUE_LABEL: Record<IssueState, string> = {
  open: '논의 중',
  settled: '결론',
  unsettled: '결론 없이 끝났어요',
};

interface Props {
  view: MeetingView;
  /** 쟁점 번호를 받아 대화에서 그 쟁점이 열린 곳을 보여 준다 */
  onIssue: (number: number) => void;
}

export function ProgressPanel({ view, onIssue }: Props) {
  const said = view.turns.filter((t) => t.kind === 'say').length;
  const now = currentStep(view);
  const issues = issuesOf(view);
  const files = view.materials.map((m) => `${m.name} (${m.length.toLocaleString('ko')}자)`);
  return (
    <Panel>
      <PanelTitle>
        <span title={view.topic} className="line-clamp-4 text-pretty whitespace-pre-wrap">
          {view.topic}
        </span>
      </PanelTitle>
      {files.length > 0 && <Hint>자료: {files.join(', ')}</Hint>}
      <ol className="mt-4 grid gap-2">
        {stepsOf(view).map((step, index) => (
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
            {index < now && <span className="sr-only">완료</span>}
            {step.id === 'debate' && said > 0 && (
              <span className="text-[13px] font-normal text-label-secondary">발언 {said}번</span>
            )}
          </li>
        ))}
      </ol>
      {issues.length > 0 && (
        <>
          <h3 className="mt-5 mb-2 text-sm font-bold">쟁점</h3>
          <ol className="grid gap-4 text-sm leading-[1.6]">
            {issues.map(({ issue, settled, state }, index) => (
              <li key={index} className="flex gap-2">
                <span className="w-4 shrink-0 text-right text-label-secondary">{index + 1}.</span>
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onIssue(index + 1)}
                    className="block text-left font-medium text-pretty hover:underline"
                  >
                    {issue}
                  </button>
                  <Settled state={state} text={settled ?? ''} />
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
    </Panel>
  );
}

/** 이보다 길면 세 줄을 넘을 수 있다 */
const LONG = 70;

/** 쟁점의 결론. 길면 세 줄만 보이고 펼쳐서 읽는다 */
function Settled({ state, text }: { state: IssueState; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-1 text-label-secondary">
      <p className={cn('text-pretty', !open && 'line-clamp-3')}>
        <span
          className={cn(
            'font-semibold',
            state === 'settled' && 'text-positive',
            state === 'open' && 'text-accent',
          )}
        >
          {ISSUE_LABEL[state]}
        </span>{' '}
        {text}
      </p>
      {text.length > LONG && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="mt-0.5 text-[13px] text-accent hover:underline"
        >
          {open ? '접기' : '더 보기'}
        </button>
      )}
    </div>
  );
}
