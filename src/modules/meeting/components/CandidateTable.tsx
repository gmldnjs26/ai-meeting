import type { MeetingView } from '@/api/schema';
import { cn } from '@/lib/cn';
import { toneOf } from '@/modules/_common/components/Avatar';
import { Hint } from '@/modules/_common/components/Text';

import { type CandidateRow, candidateRows } from '../utils/view';

const OUTCOMES = {
  picked: { label: '추천', color: 'text-positive' },
  runnerUp: { label: '다음 후보', color: 'text-accent' },
  dropped: { label: '탈락', color: 'text-label-secondary' },
} as const;

/** 후보마다 참가자의 점수와 고르거나 떨어진 이유. 좁은 화면에서는 표만 옆으로 민다 */
export function CandidateTable({ view }: { view: MeetingView }) {
  const rows = candidateRows(view);
  return (
    <div className="grid gap-2">
      <Hint>
        토론하기 전에 서로의 답을 보지 않고 매긴 점수예요(5점 만점). 점수에 마우스를 올리면 이유가
        나와요.
      </Hint>
      <div className="overflow-x-auto rounded-[10px] border border-separator bg-well">
        <table className="w-full min-w-140 text-[15px] leading-normal">
          <thead className="text-[13px] text-label-secondary">
            <tr>
              <th className="px-4 py-2.5 text-left font-normal">후보</th>
              {view.agents.map((agent, index) => (
                <th
                  key={agent.id}
                  title={agent.name}
                  className={cn('w-14 py-2.5 text-center font-bold', toneOf(index).text)}
                >
                  {agent.name.slice(0, 2)}
                  <span className="sr-only"> {agent.name}</span>
                </th>
              ))}
              <th className="w-16 px-3 py-2.5 text-center font-normal">평균</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <Row key={row.candidate.id} row={row} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Row({ row: { candidate, scores, average, verdict } }: { row: CandidateRow }) {
  const outcome = verdict === null ? null : OUTCOMES[verdict.outcome];
  return (
    <tr className="border-t border-separator align-top">
      <th scope="row" className="px-4 py-3 text-left font-normal">
        <span className="font-bold">{candidate.title}</span>
        {outcome !== null && (
          <span className={cn('ml-2 text-[13px] font-bold whitespace-nowrap', outcome.color)}>
            {outcome.label}
          </span>
        )}
        <p className="mt-0.5 text-sm text-pretty text-label-secondary">
          {verdict?.reason ?? candidate.description}
        </p>
      </th>
      {scores.map((score, index) => (
        <td key={index} title={score?.reason} className="py-3 text-center tabular-nums">
          {score?.score ?? '–'}
        </td>
      ))}
      <td className="px-3 py-3 text-center font-bold tabular-nums">{average?.toFixed(1) ?? '–'}</td>
    </tr>
  );
}
