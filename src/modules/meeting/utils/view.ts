import { HOST_ID, type MeetingView, SUMMARIZER_ID, USER_ID } from '@/api/schema';

import { STEPS } from '../consts/steps';

/** 지금 몇 번째 단계인가. 끝났으면 단계 수와 같다 */
export function currentStep({ status, failedPhase }: MeetingView): number {
  if (status === 'done') return STEPS.length;
  const id = status === 'error' ? failedPhase : status === 'paused' ? 'debate' : status;
  return STEPS.findIndex((step) => step.id === id);
}

export const agentIndex = ({ agents }: MeetingView, id: string) =>
  agents.findIndex((a) => a.id === id);

const SPECIAL_NAMES: Record<string, string> = {
  [HOST_ID]: '사회자',
  [USER_ID]: '나',
  [SUMMARIZER_ID]: '서기',
};

export const agentName = (view: MeetingView, id: string) =>
  view.agents[agentIndex(view, id)]?.name ?? SPECIAL_NAMES[id] ?? id;

/** 사회자가 연 쟁점과 그 결론. 결론은 다음 사회자 발언에 들어 있다 */
export function issuesOf({ turns }: MeetingView): { issue: string; settled: string | null }[] {
  const hosts = turns.filter((t) => t.kind === 'host');
  return hosts.flatMap((host, index) =>
    host.issue === null ? [] : [{ issue: host.issue, settled: hosts[index + 1]?.settled ?? null }],
  );
}
