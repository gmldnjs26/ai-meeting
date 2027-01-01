import { restoreMeeting } from './restore';

const base = {
  id: 'x',
  topic: '주제',
  createdAt: '2026-01-01T00:00:00.000Z',
  status: 'done',
  messages: [],
  ideas: [],
  errors: [],
};
const current = { ...base, agents: [], materials: [], turns: [] };

test('첫 버전의 회의를 지금 형태로 바꾼다', () => {
  const meeting = restoreMeeting({ ...base, participants: ['claude'], roles: { claude: '역할' } });
  expect(meeting.agents).toEqual([
    { id: 'claude', name: 'Claude', provider: 'claude', model: '', prompt: '역할' },
  ]);
  expect(meeting).toMatchObject({ status: 'done', materials: [], turns: [] });
});
test('토론 방식 이전에 멈춘 회의는 다시 시도할 수 없게 닫는다', () => {
  for (const status of ['pick', 'summarize', 'error']) {
    const old = { ...base, status, agents: [], materials: [], failedPhase: 'critique' };
    const meeting = restoreMeeting(old);
    expect(meeting.status).toBe('error');
    expect(meeting.failedPhase).toBeUndefined();
  }
});
test('토론하던 회의는 멈춘 단계에서 다시 시작할 수 있게 한다', () => {
  const meeting = restoreMeeting({ ...current, status: 'closing', speaking: ['a1'] });
  expect(meeting).toMatchObject({ status: 'error', failedPhase: 'closing', speaking: [] });
});
test('사용자가 멈춘 회의는 그대로 둔다', () => {
  expect(restoreMeeting({ ...current, status: 'paused' }).status).toBe('paused');
});

test('근거를 표시하기 전의 기획안도 읽는다', () => {
  const old = {
    title: '안',
    summary: '',
    reasons: ['이유'],
    plan: [],
    disagreements: [],
    risks: [],
    nextActions: [],
  };
  const messages = [{ author: 'claude', at: '', phase: 'summarize', content: old }];
  const meeting = restoreMeeting({ ...current, result: old, messages });
  const upgraded = { verdict: 'adopt', reasons: [{ text: '이유', basis: null, factId: '' }] };
  expect(meeting.result).toMatchObject(upgraded);
  expect(meeting.messages[0].content).toMatchObject(upgraded);
});
