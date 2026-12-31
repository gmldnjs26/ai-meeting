import type { MeetingView } from '@/api/schema';

import { STEPS } from '../consts/steps';

/** 지금 몇 번째 단계인가. 끝났으면 단계 수와 같다 */
export function currentStep({ status, failedPhase }: MeetingView): number {
  if (status === 'done') return STEPS.length;
  const id = status === 'error' ? failedPhase : status;
  return STEPS.findIndex((step) => step.id === id);
}

export const agentIndex = ({ agents }: MeetingView, id: string) =>
  agents.findIndex((a) => a.id === id);

export const agentName = (view: MeetingView, id: string) =>
  view.agents[agentIndex(view, id)]?.name ?? id;

/** 한 아이디어가 받은 지적 */
export function critiquesOf({ messages }: MeetingView, ideaId: string) {
  return messages.flatMap((m) =>
    m.phase === 'critique'
      ? m.content.critiques
          .filter((c) => c.ideaId === ideaId)
          .map((c) => ({ author: m.author, weakness: c.weakness }))
      : [],
  );
}
