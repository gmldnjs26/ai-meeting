import type { Turn } from '@/api/schema';

import { afterCheck, afterDebate, nextStep, SAYS_PER_ISSUE, unansweredUserTurns } from './flow';

const agents = ['a1', 'a2', 'a3'].map((id) => ({ id }));
const options = { maxTurns: 30, finishRequested: false };
/** `seen`은 따로 주지 않으면 앞의 발언을 모두 읽은 것으로 한다 */
const talk = (...list: Partial<Turn>[]): Turn[] =>
  list.map((t, index) => ({
    id: `t${index + 1}`,
    kind: 'say',
    author: 'a1',
    at: '',
    text: '',
    replyTo: null,
    askTo: null,
    issue: null,
    settled: null,
    seen: index,
    alsoRaised: [],
    stance: null,
    changed: null,
    changedBy: null,
    facts: [],
    ...t,
  }));
const host: Partial<Turn> = { kind: 'host', author: 'host', issue: '쟁점' };
const say = (author: string, patch: Partial<Turn> = {}) => ({ author, ...patch });
const round = [host, say('a1'), say('a2'), say('a3')];
const speaker = (turns: Turn[]) => nextStep(turns, agents, options);

test('사회자가 열고 지목한 사람부터 모두 한 번씩 말한다', () => {
  expect(speaker([])).toEqual({ kind: 'host', last: false });
  expect(speaker(talk({ ...host, askTo: 'a2' }))).toMatchObject({ kind: 'say', fallback: 'a2' });
  expect(speaker(talk(host, say('a2', { askTo: 'a2' })))).toMatchObject({
    kind: 'say',
    fallback: 'a1',
  });
  expect(speaker(talk(host, say('a2'), say('a1')))).toMatchObject({ kind: 'say', fallback: 'a3' });
});
test('반박당한 사람이 바로 답하고 지목이 있으면 지목이 먼저다', () => {
  const rebuttal = say('a1', { replyTo: 't4' });
  expect(speaker(talk(...round, rebuttal))).toMatchObject({ kind: 'say', fallback: 'a3' });
  expect(speaker(talk(...round, { ...rebuttal, askTo: 'a2' }))).toMatchObject({
    kind: 'say',
    fallback: 'a2',
  });
});
test('두 사람만 주고받으면 다른 사람에게 넘긴다', () => {
  const duel = [say('a1', { askTo: 'a3' }), say('a3', { askTo: 'a1' })];
  expect(speaker(talk(...round, ...duel, say('a1', { askTo: 'a3' })))).toMatchObject({
    kind: 'say',
    fallback: 'a2',
  });
});
test('같은 쟁점에서 정한 만큼 말하면 사회자가 정리한다', () => {
  const says = Array.from({ length: SAYS_PER_ISSUE }, (_, i) => say(agents[i % 3].id));
  expect(speaker(talk(host, ...says))).toEqual({ kind: 'host', last: false });
});
test('사회자가 끝냈거나 사용자가 끝내라고 하면 마무리하고, 상한에 닿으면 결론부터 낸다', () => {
  const close = { kind: 'close' };
  expect(speaker(talk(...round, { ...host, issue: null }))).toEqual(close);
  expect(nextStep(talk(...round), agents, { ...options, finishRequested: true })).toEqual(close);
  expect(nextStep(talk(...round), agents, { ...options, maxTurns: 3 })).toEqual({
    kind: 'host',
    last: true,
  });
});
const fact = (verdict: 'confirmed' | 'wrong') => ({
  id: 'f1',
  claim: '',
  verdict,
  finding: '',
  sources: [],
});
const check = (verdict: 'confirmed' | 'wrong'): Partial<Turn> => ({
  kind: 'check',
  author: 'checker',
  facts: [fact(verdict)],
});
const ended = [...round, { ...host, issue: null }];
test('토론이 끝나면 사실을 확인하고 틀린 주장이 있을 때만 토론을 다시 연다', () => {
  expect(afterDebate(talk(...ended), false)).toBe('check');
  expect(afterCheck(talk(...ended, check('confirmed')), false)).toBe('closing');
  const wrong = talk(...ended, check('wrong'));
  expect(afterCheck(wrong, false)).toBe('debate');
  expect(speaker(wrong)).toEqual({ kind: 'host', last: false });
});
test('사용자가 끝내라고 했으면 틀린 주장이 있어도 다시 열지 않는다', () => {
  expect(afterCheck(talk(...ended, check('wrong')), true)).toBe('closing');
});
test('다시 연 토론은 정한 만큼만 말하고, 두 번째 확인 뒤에는 끝낸다', () => {
  const says = Array.from({ length: SAYS_PER_ISSUE }, (_, i) => say(agents[i % 3].id));
  const reopened = [...ended, check('wrong'), host, ...says];
  expect(speaker(talk(...reopened))).toEqual({ kind: 'host', last: true });
  const closed = [...reopened, { ...host, issue: null }];
  expect(speaker(talk(...closed))).toEqual({ kind: 'close' });
  expect(afterDebate(talk(...closed), false)).toBe('check');
  expect(afterCheck(talk(...closed, check('wrong')), false)).toBe('closing');
});
test('답을 쓰는 사이에 온 사용자의 말은 다음 사람이 답할 때까지 남는다', () => {
  const user: Partial<Turn> = { kind: 'user', author: 'user' };
  const late = talk(host, user, say('a1', { seen: 1 }));
  expect(unansweredUserTurns(late).map((t) => t.id)).toEqual(['t2']);
  expect(unansweredUserTurns(talk(host, user, say('a1')))).toEqual([]);
});
test('새 쟁점의 첫 발언은 아무도 손을 들지 않아도 건너뛰지 않는다', () => {
  expect(speaker(talk(host))).toMatchObject({ canSkip: false });
  expect(speaker(talk(host, say('a1')))).toMatchObject({ canSkip: true });
});
