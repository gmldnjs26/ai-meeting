import type { MeetingView, Turn } from '@/api/schema';
import { cn } from '@/lib/cn';
import { toneOf } from '@/modules/_common/components/Avatar';

import { agentIndex, agentName } from '../utils/view';

const STANCES = {
  agree: { label: '찬성', color: 'text-positive' },
  partial: { label: '일부 인정', color: 'text-label' },
  rebut: { label: '반박', color: 'text-negative' },
  ask: { label: '질문', color: 'text-label' },
} as const;

/** 이름 옆에 누구의 말에 어떻게 답하는지 적는다. 마지막 입장에서는 생각이 바뀌었는지 적는다 */
export function StanceNote({ view, turn }: { view: MeetingView; turn: Turn }) {
  if (turn.kind === 'closing') {
    if (turn.changed === null) return null;
    return (
      <p className="text-[13px] text-label-secondary">
        {turn.changed ? <b className="text-positive">입장 바꿈</b> : <b>입장 유지</b>}
        {turn.changedBy !== null && (
          <>
            {' · '}
            <Name view={view} id={turn.changedBy} />의 말에
          </>
        )}
      </p>
    );
  }
  const target = view.turns.find((t) => t.id === turn.replyTo);
  // 사회자의 질문에 답하는 것은 반박이나 찬성이 아니다
  if (target === undefined || target.kind === 'host' || target.kind === 'check') return null;
  const stance = turn.stance === null || turn.stance === 'state' ? null : STANCES[turn.stance];
  return (
    <p className="text-[13px] text-label-secondary">
      {stance !== null && <b className={stance.color}>{stance.label}</b>}
      <span aria-hidden> → </span>
      <Name view={view} id={target.author} />
    </p>
  );
}

function Name({ view, id }: { view: MeetingView; id: string }) {
  const index = agentIndex(view, id);
  return <span className={cn(index >= 0 && toneOf(index).text)}>{agentName(view, id)}</span>;
}
