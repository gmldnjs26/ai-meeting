import { type MeetingView, meetingViewSchema } from '@/api/schema';

import {
  agentName,
  candidateRows,
  currentStep,
  issueNumber,
  issuesOf,
  stepsOf,
  waitedBefore,
} from './view';

const view = (patch: object = {}): MeetingView =>
  meetingViewSchema.parse({
    id: 'x',
    topic: '주제',
    createdAt: '2026-01-01T00:00:00.000Z',
    status: 'debate',
    agents: [{ id: 'a1', name: '기획자', provider: 'claude', model: 'opus', prompt: '' }],
    materials: [],
    errors: [],
    ...patch,
  });

const host = (issue: string | null, settled: string | null) => ({
  id: 't',
  kind: 'host',
  author: 'host',
  at: '',
  text: '',
  replyTo: null,
  askTo: null,
  issue,
  settled,
  seen: 0,
});

test('단계 순서 — 멈추면 토론, 중단되면 멈춘 단계, 끝나면 마지막 다음', () => {
  expect(currentStep(view({ status: 'paused' }))).toBe(0);
  expect(currentStep(view({ status: 'error', failedPhase: 'closing' }))).toBe(2);
  expect(currentStep(view({ status: 'done' }))).toBe(3);
});
test('채점과 사실 확인이 없던 옛 회의에는 그 단계를 보여 주지 않는다', () => {
  const ids = (patch: object) => stepsOf(view(patch)).map((s) => s.id);
  expect(ids({ status: 'done' })).toEqual(['debate', 'closing', 'summarize']);
  expect(ids({ status: 'candidates' })).toHaveLength(5);
  expect(currentStep(view({ status: 'candidates' }))).toBe(0);
});
test('후보는 평균 점수가 높은 것부터이고 채점하지 않은 칸은 비운다', () => {
  const candidates = ['c1', 'c2', 'c3'].map((id) => ({ id, title: id, description: '' }));
  const score = (candidateId: string, value: number) => ({
    author: 'a1',
    candidateId,
    score: value,
    reason: '',
  });
  const rows = candidateRows(view({ candidates, scores: [score('c1', 2), score('c2', 4)] }));
  expect(rows.map((r) => r.candidate.id)).toEqual(['c2', 'c1', 'c3']);
  expect(rows[2]).toMatchObject({ scores: [null], average: null });
});
test('참가자가 아닌 사람의 이름', () => {
  expect(agentName(view(), 'a1')).toBe('기획자');
  expect(agentName(view(), 'host')).toBe('사회자');
  expect(agentName(view(), 'zz')).toBe('zz');
});
const say = (author: string, alsoRaised: string[] = []) => ({
  ...host(null, null),
  kind: 'say',
  author,
  alsoRaised,
});

test('쟁점의 결론은 다음 사회자 발언에서 가져온다', () => {
  const turns = [host('첫째', null), host('둘째', '첫째 결론')];
  const first = { issue: '첫째', settled: '첫째 결론', state: 'settled' };
  const second = { issue: '둘째', settled: null };
  expect(issuesOf(view({ turns }))).toEqual([first, { ...second, state: 'open' }]);
  expect(issuesOf(view({ turns, status: 'done' }))).toEqual([
    first,
    { ...second, state: 'unsettled' },
  ]);
});
test('쟁점 번호는 끝내는 사회자 발언에서 늘지 않는다', () => {
  const { turns } = view({ turns: [host('첫째', null), host('둘째', '결론'), host(null, '결론')] });
  expect(turns.map((t) => issueNumber(turns, t))).toEqual([1, 2, 2]);
});
test('기다린 횟수는 말하고 나면 다시 센다', () => {
  const { turns } = view({ turns: [say('a2', ['a1']), say('a3', ['a1']), say('a1'), say('a2')] });
  expect(waitedBefore(turns, turns[2], 'a1')).toBe(2);
  expect(waitedBefore(turns, undefined, 'a1')).toBe(0);
});
