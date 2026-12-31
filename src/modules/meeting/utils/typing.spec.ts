import { advanceTyping, typedParts } from './typing';

const say = (text: string) => ({ kind: 'say' as const, text, issue: null, settled: null });
const user = { ...say('끼어들기'), kind: 'user' as const };

test('한 발언을 다 찍어야 다음 발언으로 넘어간다', () => {
  const turns = [say('12345'), say('67890')];
  expect(advanceTyping({ shown: 0, chars: 0 }, turns, 3)).toEqual({ shown: 0, chars: 3 });
  expect(advanceTyping({ shown: 0, chars: 3 }, turns, 3)).toEqual({ shown: 1, chars: 0 });
});
test('사용자의 말과 그 앞의 말은 바로 보인다', () => {
  expect(advanceTyping({ shown: 0, chars: 1 }, [say('12345'), user], 1)).toEqual({
    shown: 2,
    chars: 0,
  });
});
test('많이 밀렸으면 모두 바로 보인다', () => {
  const turns = Array.from({ length: 12 }, () => say('12345'));
  expect(advanceTyping({ shown: 0, chars: 0 }, turns, 1).shown).toBe(12);
});
test('사회자의 발언은 결론, 쟁점, 말의 순서로 찍는다', () => {
  const host = { kind: 'host' as const, settled: '결론', issue: '쟁점', text: '말' };
  expect(typedParts(host, 3)).toEqual({ settled: '결론', issue: '쟁', text: '' });
  expect(typedParts(host, Infinity)).toEqual({ settled: '결론', issue: '쟁점', text: '말' });
});
