import type { Usage } from '@/api/schema';

export interface Cost {
  calls: number;
  tokens: number;
  usd: number;
  /** 단가를 몰라 `usd`에서 빠진 호출 수 */
  unpriced: number;
}

export const sumCost = (usage: readonly Usage[]): Cost =>
  usage.reduce(
    (sum, u) => ({
      calls: sum.calls + 1,
      tokens: sum.tokens + u.inputTokens + u.outputTokens,
      usd: sum.usd + (u.costUsd ?? 0),
      unpriced: sum.unpriced + (u.costUsd === null ? 1 : 0),
    }),
    { calls: 0, tokens: 0, usd: 0, unpriced: 0 },
  );

/** 사람별 비용. 많이 쓴 사람부터 */
export function costByAuthor(usage: readonly Usage[]): (Cost & { author: string })[] {
  const authors = [...new Set(usage.map((u) => u.author))];
  return authors
    .map((author) => ({ author, ...sumCost(usage.filter((u) => u.author === author)) }))
    .sort((a, b) => b.usd - a.usd);
}

/** 1센트보다 작은 값이 $0.00으로 보이지 않게 한다 */
export const formatUsd = (usd: number) =>
  usd > 0 && usd < 0.01 ? '$0.01 미만' : `$${usd.toFixed(2)}`;
