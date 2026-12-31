import type { Member, Turn } from '@/api/schema';

import { nextSpeaker, says } from './flow';

export interface Hand {
  author: string;
  /** 말하고 싶은 정도. 0이면 손을 들지 않은 것이다 */
  will: number;
}

/**
 * 모두의 답을 기다린다. 다만 누군가 손을 들고 나면 `graceMs`까지만 더 기다린다.
 * 모델마다 답하는 속도가 크게 달라서 먼저 온 답만 받으면 빠른 모델이 발언권을 독차지한다.
 * 실패한 사람은 손을 들지 않은 것으로 보고, 모두 실패하면 그 오류를 던진다.
 */
export function collectHands<T extends Hand>(
  asks: readonly Promise<T>[],
  graceMs: number,
): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const raised: T[] = [];
    let answered = 0;
    let failed = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = (error?: unknown) => {
      answered += 1;
      if (answered < asks.length) return;
      clearTimeout(timer);
      if (failed === asks.length) reject(error);
      else resolve([...raised]);
    };
    for (const ask of asks) {
      ask.then(
        (hand) => {
          if (hand.will > 0) {
            raised.push(hand);
            timer ??= setTimeout(() => resolve([...raised]), graceMs);
          }
          settle();
        },
        (error: unknown) => {
          failed += 1;
          settle(error);
        },
      );
    }
  });
}

/** 마지막으로 말한 뒤 손을 들고도 말하지 못한 횟수 */
function waited(id: string, turns: readonly Turn[]): number {
  const spokeAt = turns.findLastIndex((t) => t.kind === 'say' && t.author === id);
  return turns.slice(spokeAt + 1).filter((t) => t.alsoRaised.includes(id)).length;
}

/**
 * 가장 말하고 싶은 사람. 기다린 횟수를 더해서, 두 사람이 서로 반박하는 동안에도 다른 사람이 끼어들 수 있게 한다.
 * 같으면 지목되거나 반박당한 사람, 그다음은 적게 말한 사람이다.
 */
export function chooseHand<T extends Hand>(
  hands: readonly T[],
  turns: readonly Turn[],
  agents: readonly Pick<Member, 'id'>[],
): T | undefined {
  const strength = (hand: Hand) => hand.will + waited(hand.author, turns);
  const strongest = Math.max(...hands.map(strength));
  const tied = hands.filter((h) => strength(h) === strongest);
  const called = nextSpeaker(turns, agents);
  const count = (id: string) => says(turns).filter((t) => t.author === id).length;
  return (
    tied.find((h) => h.author === called) ??
    tied.toSorted((a, b) => count(a.author) - count(b.author))[0]
  );
}
