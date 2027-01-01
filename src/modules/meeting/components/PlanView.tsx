import type { Basis, Fact, Grounded, MeetingView, Plan } from '@/api/schema';
import { cn } from '@/lib/cn';
import { buttonClass } from '@/modules/_common/components/Button';
import { Card } from '@/modules/_common/components/Panel';
import { Hint } from '@/modules/_common/components/Text';

import { factsOf } from '../utils/view';
import { CandidateTable } from './CandidateTable';
import { FactList, Sources } from './FactList';

const CONFIDENCE = { high: '높음', medium: '중간', low: '낮음' } as const;

/** 최종 기획안. 짧은 결론만 먼저 보이고 나머지는 펼쳐서 읽는다 */
export function PlanView({ view, plan }: { view: MeetingView; plan: Plan }) {
  const facts = factsOf(view);
  return (
    <article className="grid gap-6">
      <header className="grid justify-items-start gap-3">
        {plan.verdict === 'none' && (
          <p className="rounded-full border border-negative px-3 text-sm font-bold text-negative">
            추천할 안 없음
          </p>
        )}
        <h2 className="text-[26px] leading-snug font-bold text-balance">{plan.title}</h2>
        <p className="text-pretty whitespace-pre-wrap">{plan.summary}</p>
        {(plan.confidence !== null || plan.weakness !== '') && (
          <dl className="grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 rounded-xl border border-separator bg-well px-4 py-3">
            {plan.confidence !== null && (
              <>
                <dt className="text-label-secondary">확신</dt>
                <dd className="font-bold">{CONFIDENCE[plan.confidence]}</dd>
              </>
            )}
            {plan.weakness !== '' && (
              <>
                <dt className="text-label-secondary">가장 큰 약점</dt>
                <dd className="text-pretty">{plan.weakness}</dd>
              </>
            )}
          </dl>
        )}
        <a href={`/api/meetings/${view.id}/markdown`} className={buttonClass('primary')}>
          .md로 저장
        </a>
      </header>
      <div className="border-b border-separator">
        {view.candidates.length > 0 && (
          <PlanSection title="후보 비교" count={view.candidates.length} open>
            <CandidateTable view={view} />
          </PlanSection>
        )}
        {plan.details !== '' && (
          <PlanSection title="자세한 설명">
            <p className="text-pretty whitespace-pre-wrap">{plan.details}</p>
          </PlanSection>
        )}
        <PlanSection title="다음 할 일" count={plan.nextActions.length}>
          <Bullets items={plan.nextActions} />
        </PlanSection>
        <PlanSection title="실행 계획" count={plan.plan.length}>
          <Bullets items={plan.plan} ordered />
        </PlanSection>
        <PlanSection title="선정 이유" count={plan.reasons.length}>
          <GroundedList items={plan.reasons} facts={facts} />
        </PlanSection>
        <PlanSection title="갈린 의견" count={plan.disagreements.length}>
          <div className="grid gap-3">
            {plan.disagreements.map(({ issue, positions }, index) => (
              <Card key={index}>
                <h4 className="mb-2 font-bold text-balance">{issue}</h4>
                <Bullets items={positions} />
              </Card>
            ))}
          </div>
        </PlanSection>
        <PlanSection title="위험 요소" count={plan.risks.length}>
          <GroundedList items={plan.risks} facts={facts} />
        </PlanSection>
        <PlanSection title="웹에서 확인한 사실" count={facts.length}>
          <FactList facts={facts} />
        </PlanSection>
      </div>
    </article>
  );
}

interface SectionProps {
  title: string;
  /** 0이면 보여 주지 않는다 */
  count?: number;
  open?: boolean;
  children: React.ReactNode;
}

function PlanSection({ title, count, open = false, children }: SectionProps) {
  if (count === 0) return null;
  return (
    <details open={open} className="border-t border-separator">
      <summary className="py-3.5">
        <h3 className="ml-1 inline text-lg font-bold">{title}</h3>
        {count !== undefined && (
          <span className="ml-2 text-[13px] text-label-secondary tabular-nums">{count}</span>
        )}
      </summary>
      <div className="pt-1 pb-6">{children}</div>
    </details>
  );
}

function Bullets({ items, ordered = false }: { items: readonly string[]; ordered?: boolean }) {
  const List = ordered ? 'ol' : 'ul';
  return (
    <List
      className={cn(
        'grid gap-3 pl-[22px] marker:text-label-secondary',
        ordered ? 'list-decimal' : 'list-disc',
      )}
    >
      {items.map((item, index) => (
        <li key={index} className="text-pretty whitespace-pre-wrap">
          {item}
        </li>
      ))}
    </List>
  );
}

const BASES: Record<Basis, { label: string; color: string }> = {
  confirmed: { label: '확인됨', color: 'border-positive text-positive' },
  material: { label: '자료', color: 'border-accent text-accent' },
  estimate: { label: '추정', color: 'border-agent-5 text-agent-5' },
  assumption: { label: '가정', color: 'border-agent-1 text-agent-1' },
  judgment: { label: '의견', color: 'border-separator text-label-secondary' },
};

/** 문장마다 무엇을 믿고 하는 말인지 표시한다 */
function GroundedList({ items, facts }: { items: readonly Grounded[]; facts: readonly Fact[] }) {
  return (
    <div className="grid gap-4">
      {items.some((item) => item.basis !== null) && (
        <Hint>
          확인됨은 웹에서 가려진 사실, 자료는 올린 자료와 내 답, 추정은 확인하지 못한 사실, 가정은
          토론에서 정한 전제, 의견은 참가자의 판단이에요.
        </Hint>
      )}
      <ul className="grid gap-3">
        {items.map(({ text, basis, factId }, index) => {
          const fact = facts.find((f) => f.id === factId);
          return (
            <li key={index} className="grid gap-1">
              <p className="text-pretty whitespace-pre-wrap">
                {basis !== null && (
                  <span
                    className={cn(
                      'mr-2 rounded-md border px-1.5 py-0.5 text-[13px] font-bold whitespace-nowrap',
                      BASES[basis].color,
                    )}
                  >
                    {BASES[basis].label}
                  </span>
                )}
                {text}
              </p>
              {fact !== undefined && <Sources fact={fact} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
