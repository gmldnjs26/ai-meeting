import { type Grounded, type Meeting, type Plan, planSchema } from '@/api/schema';

/** 서기에게 요구하는 형식. 옛 회의를 위해 비워 둔 값도 반드시 채우게 한다 */
export const planReplySchema = planSchema.extend({
  confidence: planSchema.shape.confidence.unwrap(),
});

/** 서기가 붙인 표시를 기록과 맞춘다. 출처가 없는 "확인됨"과 빠뜨린 후보를 그대로 두지 않는다 */
export function tidyPlan(
  plan: Plan,
  { candidates, turns }: Pick<Meeting, 'candidates' | 'turns'>,
): Plan {
  const checked = new Set(
    turns.flatMap((t) => t.facts).flatMap((f) => (f.verdict === 'unknown' ? [] : [f.id])),
  );
  const ground = ({ text, basis, factId }: Grounded): Grounded => {
    if (basis !== 'confirmed') return { text, basis, factId: '' };
    return checked.has(factId.trim())
      ? { text, basis, factId: factId.trim() }
      : { text, basis: 'estimate', factId: '' };
  };
  let picked = false;
  return {
    ...plan,
    reasons: plan.reasons.map(ground),
    risks: plan.risks.map(ground),
    candidates: candidates.map(({ id }) => {
      const found = plan.candidates.find((c) => c.id.trim() === id);
      if (found === undefined) {
        return { id, outcome: 'dropped', reason: '토론에서 다루지 않았어요.' };
      }
      // 고른 안은 하나뿐이고, 추천할 안이 없으면 하나도 없다
      const allowed = found.outcome !== 'picked' || (plan.verdict === 'adopt' && !picked);
      picked ||= found.outcome === 'picked';
      return { id, outcome: allowed ? found.outcome : 'runnerUp', reason: found.reason };
    }),
  };
}
