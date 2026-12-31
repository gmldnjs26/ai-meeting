import type { Meeting } from '@/api/schema';

import { promptFor, systemFor } from './prompts';

const meeting: Meeting = {
  id: 'x',
  topic: '냉장고',
  createdAt: '2026-01-01T00:00:00.000Z',
  status: 'critique',
  agents: [
    { id: 'a1', name: '기획자', provider: 'claude', model: 'opus', prompt: '' },
    { id: 'a2', name: '전략가', provider: 'gemini', model: 'g', prompt: '' },
  ],
  materials: [{ name: 'memo.txt', text: '자료 본문' }],
  messages: [],
  ideas: [
    { id: 'I1', title: '내 것', description: '', author: 'a1' },
    { id: 'I2', title: '남의 것', description: '', author: 'a2' },
  ],
  pick: { ideaIds: ['I2'], note: '작게' },
  errors: [],
};

test('비판 단계는 자기 아이디어와 작성자 이름을 숨긴다', () => {
  const prompt = promptFor('critique', meeting, 'a1');
  expect(prompt).toContain('[I2] 남의 것');
  expect(prompt).not.toContain('내 것');
  expect(prompt).not.toContain('전략가');
});
test('발전 단계는 고른 아이디어와 사용자의 방향만 전한다', () => {
  const prompt = promptFor('refine', meeting, 'a1');
  expect(prompt).toContain('남의 것');
  expect(prompt).toContain('사용자가 정한 방향: 작게');
  expect(prompt).not.toContain('내 것');
});
test('자료는 모든 단계에 들어간다', () => {
  for (const phase of ['ideate', 'critique', 'refine', 'summarize'] as const) {
    expect(promptFor(phase, meeting, 'a1')).toContain('<자료 이름="memo.txt">\n자료 본문');
  }
});
test('시스템 프롬프트가 비어도 이름과 회의 규칙은 들어간다', () => {
  expect(systemFor({ name: '기획자', prompt: '' })).toMatch(/"기획자"이다\.\n\n회의 규칙/);
});
