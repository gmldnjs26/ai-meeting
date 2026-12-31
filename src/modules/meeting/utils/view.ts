import {
  ADVISOR_ID,
  HOST_ID,
  type MeetingView,
  SUMMARIZER_ID,
  type Turn,
  USER_ID,
} from '@/api/schema';

import { STATUS_LABEL, STEPS } from '../consts/steps';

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
  [ADVISOR_ID]: 'Opus',
};

export const agentName = (view: MeetingView, id: string) =>
  view.agents[agentIndex(view, id)]?.name ?? SPECIAL_NAMES[id] ?? id;

export type IssueState = 'open' | 'settled' | 'unsettled';

/** 사회자가 연 쟁점과 그 결론. 결론은 다음 사회자 발언에 들어 있다. 토론이 먼저 끝나면 결론 없이 남는다 */
export function issuesOf(
  view: MeetingView,
): { issue: string; settled: string | null; state: IssueState }[] {
  const hosts = view.turns.filter((t) => t.kind === 'host');
  const debating = currentStep(view) === 0;
  return hosts.flatMap((host, index) => {
    if (host.issue === null) return [];
    const settled = hosts[index + 1]?.settled ?? null;
    const state = settled !== null ? 'settled' : debating ? 'open' : 'unsettled';
    return [{ issue: host.issue, settled, state }];
  });
}

/** 이 발언까지 열린 쟁점의 수. 1부터 센 쟁점 번호다 */
export const issueNumber = (turns: readonly Turn[], turn: Turn) =>
  turns.slice(0, turns.indexOf(turn) + 1).filter((t) => t.issue !== null).length;

/** 마지막으로 말한 뒤 이 발언 전까지 손을 들고도 말하지 못한 횟수 */
export function waitedBefore(turns: readonly Turn[], turn: Turn | undefined, id: string): number {
  const before = turn === undefined ? turns : turns.slice(0, turns.indexOf(turn));
  const spokeAt = before.findLastIndex((t) => t.kind === 'say' && t.author === id);
  return before.slice(spokeAt + 1).filter((t) => t.alsoRaised.includes(id)).length;
}

/** 브라우저 탭 제목. 다른 탭을 보고 있어도 회의가 끝났는지 알 수 있다 */
export const meetingTitle = ({ status, topic }: Pick<MeetingView, 'status' | 'topic'>) =>
  `${STATUS_LABEL[status]} · ${topic.slice(0, 40)}`;
