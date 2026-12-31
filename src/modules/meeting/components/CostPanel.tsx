import type { MeetingView } from '@/api/schema';
import { Panel } from '@/modules/_common/components/Panel';
import { Hint } from '@/modules/_common/components/Text';

import { costByAuthor, formatUsd, sumCost } from '../utils/cost';
import { agentName } from '../utils/view';

const count = (value: number) => value.toLocaleString('ko');

/** 회의에 든 비용. 합계는 늘 보이고 사람별 내역은 펼쳐서 본다 */
export function CostPanel({ view }: { view: MeetingView }) {
  if (view.usage.length === 0) return null;
  const total = sumCost(view.usage);
  const billed = sumCost(view.usage.filter((u) => u.provider === 'muse'));
  return (
    <Panel>
      <details>
        <summary className="cursor-pointer">
          <h2 className="ml-1 inline text-base font-bold">
            비용 <span className="tabular-nums">{formatUsd(total.usd)}</span>
          </h2>
        </summary>
        <div className="mt-3">
          <Hint>
            API 요금으로 환산한 값이에요. Claude와 Gemini는 이 금액이 청구되지 않고 구독 사용량에서
            빠져요.
            {billed.calls > 0 && ` Muse의 ${formatUsd(billed.usd)}는 OpenRouter에서 실제로 나가요.`}
            {total.unpriced > 0 && ` 단가를 모르는 호출 ${total.unpriced}번은 뺐어요.`}
          </Hint>
          <table className="mt-3 w-full text-[13px] tabular-nums">
            <thead className="text-label-secondary">
              <tr>
                <th className="py-1 text-left font-normal">이름</th>
                <th className="py-1 text-right font-normal">호출</th>
                <th className="py-1 text-right font-normal">토큰</th>
                <th className="py-1 text-right font-normal">환산</th>
              </tr>
            </thead>
            <tbody>
              {costByAuthor(view.usage).map((row) => (
                <tr key={row.author} className="border-t border-separator">
                  <td className="py-1.5">{agentName(view, row.author)}</td>
                  <td className="py-1.5 text-right">{row.calls}</td>
                  <td className="py-1.5 text-right">{count(row.tokens)}</td>
                  <td className="py-1.5 text-right">
                    {row.unpriced === row.calls ? '모름' : formatUsd(row.usd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Panel>
  );
}
