import { type Meeting, meetingSchema } from '@/api/schema';

import {
  advisorPrompt,
  checkPrompt,
  hostPrompt,
  sayPrompt,
  scorePrompt,
  summaryPrompt,
  systemFor,
} from './prompts';

const turn = (patch: object) => ({
  at: '',
  replyTo: null,
  askTo: null,
  issue: null,
  settled: null,
  seen: 0,
  ...patch,
});
const meeting: Meeting = meetingSchema.parse({
  id: 'x',
  topic: '냉장고',
  createdAt: '2026-01-01T00:00:00.000Z',
  status: 'debate',
  agents: [
    { id: 'a1', name: '기획자', provider: 'claude', model: 'opus', prompt: '' },
    { id: 'a2', name: '전략가', provider: 'gemini', model: 'g', prompt: '' },
  ],
  materials: [{ name: 'memo.txt', text: '자료 본문' }],
  turns: [
    turn({ id: 't1', kind: 'host', author: 'host', text: '시작', issue: '무엇을 만들까?' }),
    turn({ id: 't2', kind: 'say', author: 'a1', text: '앱이요', seen: 1 }),
    turn({ id: 't3', kind: 'say', author: 'a2', text: '아니요', replyTo: 't2', seen: 2 }),
  ],
  errors: [],
});

test('반박당한 사람에게는 그 말에 답하라고 한다', () => {
  expect(sayPrompt(meeting, meeting.agents[0])).toContain('전략가이(가) t3에서 너에게 말했다');
  expect(sayPrompt(meeting, meeting.agents[1])).not.toContain('너에게 말했다');
});
test('사용자가 끼어들면 먼저 답하라고 한다', () => {
  const user = turn({ id: 't4', kind: 'user', author: 'user', text: '예산은 0원', seen: 3 });
  const next = meetingSchema.parse({ ...meeting, turns: [...meeting.turns, user] });
  expect(sayPrompt(next, next.agents[0])).toContain('사용자가 방금 말했다(t4)');
});
test('자료와 대화는 모든 프롬프트에 들어간다', () => {
  const prompts = [
    hostPrompt(meeting, 30),
    sayPrompt(meeting, meeting.agents[0]),
    summaryPrompt(meeting),
  ];
  for (const prompt of prompts) {
    expect(prompt).toContain('<자료 이름="memo.txt">\n자료 본문');
    expect(prompt).toContain('[t3] 전략가 → t2에 답함: 아니요');
  }
});
test('시스템 프롬프트가 비어도 이름과 토론 규칙은 들어간다', () => {
  expect(systemFor({ name: '기획자', prompt: '' })).toMatch(/"기획자"이다\.\n\n토론 규칙/);
});

test('상의하는 모델은 자료, 토론, 기획안, 앞선 상의를 모두 받는다', () => {
  const result = {
    verdict: 'adopt',
    title: '냉장고 앱',
    details: '',
    confidence: null,
    weakness: '',
    candidates: [],
    summary: '',
    reasons: [],
    plan: [],
    disagreements: [],
    risks: [],
    nextActions: [],
  };
  const chat = [
    { id: 'c1', author: 'user', text: '왜 앱이야?', at: '' },
    { id: 'c2', author: 'advisor', text: '기획자가 밀었어요', at: '' },
    { id: 'c3', author: 'user', text: '웹은 어때?', at: '' },
  ];
  const prompt = advisorPrompt(meetingSchema.parse({ ...meeting, status: 'done', result, chat }));
  expect(prompt).toContain('자료 본문');
  expect(prompt).toContain('[t3] 전략가 → t2에 답함: 아니요');
  expect(prompt).toContain('냉장고 앱');
  expect(prompt).toContain('사용자: 왜 앱이야?\n\n너: 기획자가 밀었어요\n\n사용자: 웹은 어때?');
});

const scored = meetingSchema.parse({
  ...meeting,
  answers: [{ question: '무엇이 중요해요?', answer: '재미' }],
  candidates: [{ id: 'c1', title: '재료 앱', description: '남은 재료를 알려 준다' }],
  scores: [{ author: 'a1', candidateId: 'c1', score: 4, reason: '바로 쓴다' }],
});
test('채점할 때는 남의 점수를 보여 주지 않고 토론부터 보여 준다', () => {
  expect(scorePrompt(scored, scored.agents[1])).not.toContain('바로 쓴다');
  expect(sayPrompt(scored, scored.agents[1])).toContain('기획자 4점(바로 쓴다)');
});
test('시작 전에 답한 것은 모든 단계에 들어간다', () => {
  expect(scorePrompt(scored, scored.agents[0])).toContain('답: 재미');
  expect(summaryPrompt(scored)).toContain('답: 재미');
});
test('웹에서 확인하는 모델에는 주장만 준다', () => {
  expect(checkPrompt('주장')).toBe('확인할 주장: 주장');
});
