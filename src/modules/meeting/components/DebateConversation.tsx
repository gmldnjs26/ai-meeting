'use client';

import type { MeetingView, Turn } from '@/api/schema';

import { useTyping } from '../hooks/use-typing';
import { agentName } from '../utils/view';
import { HostTurn } from './HostTurn';
import { Speech } from './Speech';
import { TurnBubble } from './TurnBubble';
import { UserTurn } from './UserTurn';

/** 토론 대화. 말한 순서대로 말풍선을 쌓고 맨 아래에 지금 말하려는 사람을 보여 준다 */
export function DebateConversation({ view }: { view: MeetingView }) {
  const { shown, chars } = useTyping(view.turns);
  // 앞사람의 말이 다 찍힌 뒤에 다음 사람이 입력하는 것으로 보여 준다
  const speaking = shown >= view.turns.length ? view.speaking : [];
  return (
    <div className="grid gap-4">
      {view.turns.slice(0, shown + 1).map((turn, index) => (
        <TurnRow key={turn.id} view={view} turn={turn} chars={index < shown ? Infinity : chars} />
      ))}
      {speaking.map((id) =>
        view.agents.some((a) => a.id === id) ? (
          <Speech key={id} view={view} author={id}>
            <Typing>입력하고 있어요…</Typing>
          </Speech>
        ) : (
          <Typing key={id} centered>
            {agentName(view, id)}가 정리하고 있어요…
          </Typing>
        ),
      )}
    </div>
  );
}

function TurnRow({ view, turn, chars }: { view: MeetingView; turn: Turn; chars: number }) {
  switch (turn.kind) {
    case 'host':
      return <HostTurn turn={turn} chars={chars} />;
    case 'user':
      return <UserTurn text={turn.text} />;
    case 'say':
    case 'closing':
      return <TurnBubble view={view} turn={turn} chars={chars} />;
  }
}

function Typing({ centered = false, children }: { centered?: boolean; children: React.ReactNode }) {
  return (
    <p
      className={`text-[13px] text-label-secondary motion-safe:animate-pulse ${centered ? 'text-center' : ''}`}
    >
      {children}
    </p>
  );
}
