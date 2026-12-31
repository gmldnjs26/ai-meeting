import type { MeetingView } from '@/api/schema';

import { agentName, critiquesOf, currentStep } from './view';

const view = (patch: Partial<MeetingView> = {}): MeetingView => ({
  id: 'x',
  topic: '주제',
  createdAt: '2026-01-01T00:00:00.000Z',
  status: 'ideate',
  agents: [{ id: 'a1', name: '기획자', provider: 'claude', model: 'opus', prompt: '' }],
  materials: [],
  messages: [],
  ideas: [],
  errors: [],
  ...patch,
});

test('단계 순서 — 중단되면 멈춘 단계, 끝나면 마지막 다음', () => {
  expect(currentStep(view())).toBe(0);
  expect(currentStep(view({ status: 'error', failedPhase: 'refine' }))).toBe(3);
  expect(currentStep(view({ status: 'done' }))).toBe(5);
});
test('모르는 참가자는 id를 그대로 보여 준다', () => {
  expect(agentName(view(), 'a1')).toBe('기획자');
  expect(agentName(view(), 'zz')).toBe('zz');
});
test('그 아이디어가 받은 지적만 모은다', () => {
  const critiques = ['I1', 'I2'].map((ideaId) => ({
    ideaId,
    weakness: `${ideaId} 약점`,
    improvement: '',
  }));
  const messages = [{ phase: 'critique' as const, author: 'a1', at: '', content: { critiques } }];
  expect(critiquesOf(view({ messages }), 'I2')).toEqual([{ author: 'a1', weakness: 'I2 약점' }]);
});
