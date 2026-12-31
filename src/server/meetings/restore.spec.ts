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

test('첫 버전의 회의를 지금 형태로 바꾼다', () => {
  const meeting = restoreMeeting({ ...base, participants: ['claude'], roles: { claude: '역할' } });
  expect(meeting.agents).toEqual([
    { id: 'claude', name: 'Claude', provider: 'claude', model: '', prompt: '역할' },
  ]);
  expect(meeting.materials).toEqual([]);
});
test('진행 중이던 회의는 멈춘 단계에서 다시 시작할 수 있게 한다', () => {
  const meeting = restoreMeeting({ ...base, status: 'critique', agents: [], materials: [] });
  expect(meeting).toMatchObject({ status: 'error', failedPhase: 'critique' });
});
test('사용자 차례로 멈춘 회의는 그대로 둔다', () => {
  const meeting = restoreMeeting({ ...base, status: 'pick', agents: [], materials: [] });
  expect(meeting.status).toBe('pick');
});
