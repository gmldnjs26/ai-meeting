import type { Plan } from '@/api/schema';
import { buttonClass } from '@/modules/_common/components/Button';
import { Card } from '@/modules/_common/components/Panel';
import { Hint } from '@/modules/_common/components/Text';

/** 최종 기획안. 결론을 맨 위에, 갈린 의견을 바로 아래에 둔다 */
export function PlanView({ id, plan }: { id: string; plan: Plan }) {
  return (
    <article className="grid gap-8">
      <header className="grid justify-items-start gap-2">
        <h2 className="text-[22px] leading-snug font-bold">{plan.title}</h2>
        <p className="whitespace-pre-wrap">{plan.summary}</p>
        <a href={`/api/meetings/${id}/markdown`} className={buttonClass('primary', 'mt-2')}>
          .md로 저장
        </a>
      </header>
      <PlanSection title="갈린 의견">
        {plan.disagreements.length === 0 && <Hint>없음</Hint>}
        <div className="grid gap-3">
          {plan.disagreements.map(({ issue, positions }, index) => (
            <Card key={index}>
              <h4 className="mb-1 font-bold">{issue}</h4>
              <Bullets items={positions} />
            </Card>
          ))}
        </div>
      </PlanSection>
      <PlanSection title="실행 계획">
        <Bullets items={plan.plan} ordered />
      </PlanSection>
      <PlanSection title="선정 이유">
        <Bullets items={plan.reasons} />
      </PlanSection>
      <PlanSection title="위험 요소">
        <Bullets items={plan.risks} />
      </PlanSection>
      <PlanSection title="다음 할 일">
        <Bullets items={plan.nextActions} />
      </PlanSection>
    </article>
  );
}

function PlanSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-lg font-bold">{title}</h3>
      {children}
    </section>
  );
}

function Bullets({ items, ordered = false }: { items: readonly string[]; ordered?: boolean }) {
  if (items.length === 0) return <Hint>없음</Hint>;
  const List = ordered ? 'ol' : 'ul';
  return (
    <List className={`grid gap-1.5 pl-[22px] ${ordered ? 'list-decimal' : 'list-disc'}`}>
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </List>
  );
}
