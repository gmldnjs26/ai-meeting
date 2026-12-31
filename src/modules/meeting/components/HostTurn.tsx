import type { Turn } from '@/api/schema';

import { typedParts } from '../utils/typing';

/** 사회자의 진행. 직전 쟁점의 결론을 내리고 새 쟁점을 연다. `chars`는 지금까지 찍힌 글자 수다 */
export function HostTurn({ turn, chars }: { turn: Turn; chars: number }) {
  const { settled, issue, text } = typedParts(turn, chars);
  return (
    <section className="my-3 grid gap-2 border-y border-separator py-4 text-center">
      {settled !== '' && (
        <p className="text-sm">
          <span className="font-semibold text-positive">쟁점 결론</span> {settled}
        </p>
      )}
      {issue !== '' && <h2 className="text-lg leading-snug font-bold">{issue}</h2>}
      {text !== '' && <p className="text-sm text-label-secondary">사회자: {text}</p>}
    </section>
  );
}
