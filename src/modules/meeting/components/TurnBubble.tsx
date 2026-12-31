import type { MeetingView, Turn } from '@/api/schema';
import { cn } from '@/lib/cn';
import { toneOf } from '@/modules/_common/components/Avatar';

import { agentIndex, agentName } from '../utils/view';
import { Speech } from './Speech';

interface Props {
  view: MeetingView;
  turn: Turn;
  /** 지금까지 찍힌 글자 수 */
  chars: number;
}

/** 참가자의 말풍선. 떨어진 말에 답할 때는 그 말을 위에 인용한다 */
export function TurnBubble({ view, turn, chars }: Props) {
  const previous = view.turns[view.turns.indexOf(turn) - 1];
  // 바로 앞말에 답하는 것은 보면 안다. 떨어진 말에 답할 때만 인용한다
  const target =
    turn.replyTo === previous?.id ? undefined : view.turns.find((t) => t.id === turn.replyTo);
  return (
    <Speech view={view} author={turn.author}>
      <div className="w-fit max-w-full rounded-xl rounded-tl-sm border border-separator bg-well px-4 py-2.5">
        {turn.kind === 'closing' && (
          <p className="mb-1 text-[13px] font-semibold text-accent">마지막 입장</p>
        )}
        {target !== undefined && (
          <p
            className={cn(
              'mb-2 line-clamp-1 border-l-3 border-separator pl-2.5 text-[13px] text-label-secondary',
              view.agents.some((a) => a.id === target.author) &&
                toneOf(agentIndex(view, target.author)).rail,
            )}
          >
            <b>{agentName(view, target.author)}</b> {target.text}
          </p>
        )}
        <p className="whitespace-pre-wrap">{turn.text.slice(0, chars)}</p>
      </div>
    </Speech>
  );
}
