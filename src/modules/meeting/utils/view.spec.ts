import { type MeetingView, meetingViewSchema } from '@/api/schema';

import { agentName, currentStep, issuesOf } from './view';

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
  expect(currentStep(view({ status: 'error', failedPhase: 'closing' }))).toBe(1);
  expect(currentStep(view({ status: 'done' }))).toBe(3);
});
test('참가자가 아닌 사람의 이름', () => {
  expect(agentName(view(), 'a1')).toBe('기획자');
  expect(agentName(view(), 'host')).toBe('사회자');
  expect(agentName(view(), 'zz')).toBe('zz');
});
test('쟁점의 결론은 다음 사회자 발언에서 가져온다', () => {
  const turns = [host('첫째', null), host('둘째', '첫째 결론'), host(null, '둘째 결론')];
  expect(issuesOf(view({ turns }))).toEqual([
    { issue: '첫째', settled: '첫째 결론' },
    { issue: '둘째', settled: '둘째 결론' },
  ]);
});
