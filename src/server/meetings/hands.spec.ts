import type { Turn } from '@/api/schema';

import { chooseHand, collectHands } from './hands';

const agents = ['a1', 'a2', 'a3'].map((id) => ({ id }));
const hand = (author: string, will: number) => ({ author, will });
const later = <T>(value: T, ms: number) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

const say = (id: string, author: string, askTo: string | null = null): Turn => ({
  id,
  kind: 'say',
  author,
  at: '',
  text: '',
  replyTo: null,
  askTo,
  issue: null,
  settled: null,
  seen: 0,
  alsoRaised: [],
  stance: null,
  changed: null,
  changedBy: null,
  facts: [],
});
const turns = [say('t1', 'a1'), say('t2', 'a2'), say('t3', 'a3'), say('t4', 'a1', 'a3')];

test('먼저 든 사람이 아니라 가장 말하고 싶은 사람이 말한다', () => {
  expect(chooseHand([hand('a3', 2), hand('a2', 4)], turns, agents)?.author).toBe('a2');
});
test('손을 들고 기다린 만큼 발언권에 가까워진다', () => {
  const missed = turns.map((t) =>
    t.id === 't3' || t.id === 't4' ? { ...t, alsoRaised: ['a2'] } : t,
  );
  expect(chooseHand([hand('a3', 4), hand('a2', 3)], turns, agents)?.author).toBe('a3');
  expect(chooseHand([hand('a3', 4), hand('a2', 3)], missed, agents)?.author).toBe('a2');
});
test('같은 정도면 지목받은 사람이 먼저다', () => {
  expect(chooseHand([hand('a2', 3), hand('a3', 3)], turns, agents)?.author).toBe('a3');
});
test('아무도 손을 들지 않으면 고르지 않는다', () => {
  expect(chooseHand([], turns, agents)).toBeUndefined();
});
test('느린 사람은 정한 만큼만 기다리고 손을 안 든 사람은 뺀다', async () => {
  const slow = later(hand('a3', 5), 200);
  const hands = await collectHands([later(hand('a1', 1), 5), later(hand('a2', 0), 5), slow], 30);
  expect(hands).toEqual([hand('a1', 1)]);
});
test('한 명의 실패는 넘어가고 모두 실패하면 오류를 던진다', async () => {
  const fail = () => Promise.reject(new Error('실패'));
  await expect(collectHands([fail(), later(hand('a2', 2), 5)], 30)).resolves.toHaveLength(1);
  await expect(collectHands([fail(), fail()], 30)).rejects.toThrow('실패');
});
