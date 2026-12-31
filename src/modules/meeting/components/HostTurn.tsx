import type { Turn } from '@/api/schema';

import { typedParts } from '../utils/typing';

interface Props {
  turn: Turn;
  /** 이 발언까지 열린 쟁점의 번호 */
  number: number;
  /** 지금까지 찍힌 글자 수 */
  chars: number;
}

/** 사회자의 진행. 직전 쟁점을 닫는 결론과 새 쟁점을 따로 보여 준다 */
export function HostTurn({ turn, number, chars }: Props) {
  const { settled, issue, text } = typedParts(turn, chars);
  const closes = turn.issue === null;
  return (
    <div className="grid gap-6">
      {settled !== '' && (
        <section className="rounded-r-xl border-l-4 border-positive bg-positive/8 px-4 py-3">
          <h3 className="mb-1 text-[13px] font-semibold text-positive">
            쟁점 {closes ? number : number - 1} 결론
          </h3>
          <p>{settled}</p>
        </section>
      )}
      {(issue !== '' || text !== '') && (
        <section
          id={closes ? undefined : `issue-${number}`}
          className="grid scroll-mt-4 gap-2 border-t border-separator pt-5"
        >
          <p className="text-[13px] font-semibold text-accent">
            {closes ? '토론 종료' : `쟁점 ${number}`}
          </p>
          {issue !== '' && <h2 className="text-xl leading-snug font-bold">{issue}</h2>}
          {text !== '' && <p className="text-label-secondary">사회자: {text}</p>}
        </section>
      )}
    </div>
  );
}
