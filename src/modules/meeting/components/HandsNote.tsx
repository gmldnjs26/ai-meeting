import type { MeetingView, Turn } from '@/api/schema';
import { Hint } from '@/modules/_common/components/Text';

import { agentName, waitedBefore } from '../utils/view';

/** 발언마다 같은 이름이 되풀이되지 않게, 두 번 이상 기다린 사람만 이름을 적는다 */
export function HandsNote({ view, turn }: { view: MeetingView; turn: Turn }) {
  const waited = waitedBefore(view.turns, turn, turn.author);
  const waiting = turn.alsoRaised
    .map((id) => ({ id, count: waitedBefore(view.turns, turn, id) + 1 }))
    .filter(({ count }) => count > 1);
  const parts = [
    waited > 1 && `${waited}번 기다린 끝에 발언`,
    turn.alsoRaised.length > 0 && `함께 손 든 사람 ${turn.alsoRaised.length}명`,
    ...waiting.map(({ id, count }) => `${agentName(view, id)} ${count}번째 기다림`),
  ].filter((part) => part !== false);
  if (parts.length === 0) return null;
  return (
    <Hint className="mt-1.5">
      <span aria-hidden className="mr-1">
        ✋
      </span>
      {parts.join(' · ')}
    </Hint>
  );
}
