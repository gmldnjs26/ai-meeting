import type { Turn } from '@/api/schema';

/** 1초에 찍는 글자 수 */
export const CHARS_PER_SECOND = 45;
/** 이보다 많이 밀리면(자리를 비웠다 돌아온 경우) 기다리게 하지 않고 바로 다 보여 준다 */
const MAX_BACKLOG = 8;

/** 화면에 찍힌 만큼. 앞의 `shown`개는 다 보이고 그다음 발언은 `chars`글자까지 보인다 */
export interface TypingState {
  shown: number;
  chars: number;
}

export type Spoken = Pick<Turn, 'kind' | 'text' | 'issue' | 'settled'>;

/** 사회자의 발언은 결론 → 쟁점 → 말의 순서로 이어서 찍는다 */
export const turnParts = ({ settled, issue, text }: Spoken) => ({
  settled: settled ?? '',
  issue: issue ?? '',
  text: text === issue ? '' : text,
});

const lengthOf = (turn: Spoken) =>
  Object.values(turnParts(turn)).reduce((sum, part) => sum + part.length, 0);

/** `amount`글자를 더 찍은 상태. 사용자가 쓴 말은 찍지 않고, 그 앞의 말도 기다리게 하지 않는다 */
export function advanceTyping(
  { shown, chars }: TypingState,
  turns: readonly Spoken[],
  amount: number,
): TypingState {
  const afterUser = turns.findLastIndex((t) => t.kind === 'user') + 1;
  const from = turns.length - shown > MAX_BACKLOG ? turns.length : Math.max(shown, afterUser);
  if (from >= turns.length) return { shown: turns.length, chars: 0 };
  const next = (from === shown ? chars : 0) + amount;
  return next >= lengthOf(turns[from])
    ? { shown: from + 1, chars: 0 }
    : { shown: from, chars: next };
}

/** 앞에서 `chars`글자까지 찍힌 발언 */
export function typedParts(turn: Spoken, chars: number) {
  const { settled, issue, text } = turnParts(turn);
  const afterSettled = chars - settled.length;
  const afterIssue = afterSettled - issue.length;
  return {
    settled: settled.slice(0, Math.max(0, chars)),
    issue: issue.slice(0, Math.max(0, afterSettled)),
    text: text.slice(0, Math.max(0, afterIssue)),
  };
}
