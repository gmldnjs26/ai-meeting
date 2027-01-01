import {
  ADVISOR_ID,
  type Candidate,
  CHECKER_ID,
  HOST_ID,
  type MeetingView,
  type Plan,
  type Score,
  SUMMARIZER_ID,
  type Turn,
  USER_ID,
} from '@/api/schema';

import { STATUS_LABEL, STEPS } from '../consts/steps';

const phaseOf = ({ status, failedPhase }: MeetingView) =>
  status === 'error' ? failedPhase : status === 'paused' ? 'debate' : status;

/** 이 회의가 거치는 단계. 후보 채점과 사실 확인이 생기기 전의 회의에는 그 단계를 보여 주지 않는다 */
export function stepsOf(view: MeetingView) {
  const done = view.status === 'done';
  return STEPS.filter(({ id }) => {
    if (id === 'candidates') return view.candidates.length > 0 || phaseOf(view) === id;
    if (id === 'check') return !done || view.turns.some((t) => t.kind === 'check');
    return true;
  });
}

/** `stepsOf`에서 지금 몇 번째 단계인가. 끝났으면 단계 수와 같다 */
export function currentStep(view: MeetingView): number {
  const steps = stepsOf(view);
  if (view.status === 'done') return steps.length;
  return steps.findIndex((step) => step.id === phaseOf(view));
}

export interface CandidateRow {
  candidate: Candidate;
  /** 참가자 순서대로. 채점하지 않았으면 null */
  scores: (Score | null)[];
  average: number | null;
  verdict: Plan['candidates'][number] | null;
}

const OUTCOME_ORDER = { picked: 0, runnerUp: 1, dropped: 2 } as const;

/** 후보 비교표의 줄. 고른 안, 다음으로 좋은 안, 떨어진 안의 순서이고 그 안에서는 평균 점수가 높은 것부터다 */
export function candidateRows(view: MeetingView): CandidateRow[] {
  const rows = view.candidates.map((candidate) => {
    const scores = view.agents.map(
      (a) => view.scores.find((s) => s.author === a.id && s.candidateId === candidate.id) ?? null,
    );
    const given = scores.filter((s) => s !== null);
    const average =
      given.length === 0 ? null : given.reduce((sum, s) => sum + s.score, 0) / given.length;
    const verdict = view.result?.candidates.find((c) => c.id === candidate.id) ?? null;
    return { candidate, scores, average, verdict };
  });
  const order = ({ verdict }: CandidateRow) =>
    verdict === null ? 0 : OUTCOME_ORDER[verdict.outcome];
  return rows.toSorted((a, b) => order(a) - order(b) || (b.average ?? 0) - (a.average ?? 0));
}

/** 토론에서 확인한 사실 모두 */
export const factsOf = (view: MeetingView) => view.turns.flatMap((t) => t.facts);

export const agentIndex = ({ agents }: MeetingView, id: string) =>
  agents.findIndex((a) => a.id === id);

const SPECIAL_NAMES: Record<string, string> = {
  [HOST_ID]: '사회자',
  [USER_ID]: '나',
  [SUMMARIZER_ID]: '서기',
  [CHECKER_ID]: '사실 확인',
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
  const debating = phaseOf(view) === 'debate';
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
export const meetingTitle = ({
  status,
  topic,
  result,
}: Pick<MeetingView, 'status' | 'topic' | 'result'>) =>
  `${STATUS_LABEL[status]} · ${(result?.title ?? topic).slice(0, 40)}`;
