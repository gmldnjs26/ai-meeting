import { config } from '../config';

interface Tokens {
  /** 캐시에서 읽은 것을 포함한 입력 */
  input: number;
  cached: number;
  output: number;
}

/** 토큰 수를 `config.json`의 공개 API 단가로 바꾼다. 단가를 모르는 모델이면 null */
export function apiCost(
  model: string,
  { input, cached, output }: Tokens,
  prices = config().prices,
): number | null {
  // `gemini-4-neon-high`처럼 뒤에 사고 수준이 붙는다
  const name = Object.keys(prices).find((key) => model === key || model.startsWith(`${key}-`));
  if (name === undefined) return null;
  const price = prices[name];
  return (
    ((input - cached) * price.input + cached * price.cachedInput + output * price.output) /
    1_000_000
  );
}
