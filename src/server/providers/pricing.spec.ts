import { apiCost } from './pricing';

const prices = { 'gemini-4-neon': { input: 3, cachedInput: 0.15, output: 15 } };
const million = 1_000_000;

test('캐시에서 읽은 입력은 싼 단가로 계산한다', () => {
  const tokens = { input: 2 * million, cached: million, output: million };
  expect(apiCost('gemini-4-neon-high', tokens, prices)).toBeCloseTo(3 + 0.15 + 15);
});
test('단가를 모르는 모델은 0이 아니라 null이다', () => {
  expect(apiCost('gemini-4-neonx', { input: 1, cached: 0, output: 1 }, prices)).toBeNull();
});
