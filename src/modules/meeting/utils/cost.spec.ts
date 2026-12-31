import type { Usage } from '@/api/schema';

import { costByAuthor, formatUsd, sumCost } from './cost';

const use = (author: string, costUsd: number | null): Usage => ({
  author,
  provider: 'claude',
  model: 'opus',
  inputTokens: 100,
  outputTokens: 10,
  costUsd,
});

test('사람별로 더해 많이 쓴 순서로 놓는다', () => {
  const rows = costByAuthor([use('a1', 0.1), use('a2', 0.5), use('a1', 0.2)]);
  expect(rows.map((r) => [r.author, r.calls, r.tokens])).toEqual([
    ['a2', 1, 110],
    ['a1', 2, 220],
  ]);
});
test('단가를 모르는 호출은 합계에서 빼고 따로 센다', () => {
  expect(sumCost([use('a1', 0.5), use('a1', null)])).toMatchObject({ usd: 0.5, unpriced: 1 });
});
test('작은 금액을 0으로 보이지 않게 한다', () => {
  expect([0, 0.004, 1.234].map(formatUsd)).toEqual(['$0.00', '$0.01 미만', '$1.23']);
});
