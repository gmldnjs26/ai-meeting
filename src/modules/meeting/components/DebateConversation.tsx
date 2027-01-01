'use client';

import { Fragment } from 'react';

import { CHECKER_ID, type MeetingView, type Turn } from '@/api/schema';
import { cn } from '@/lib/cn';
import { toneOf } from '@/modules/_common/components/Avatar';

import { useTyping } from '../hooks/use-typing';
import { agentIndex, agentName, issueNumber, waitedBefore } from '../utils/view';
import { CandidateTable } from './CandidateTable';
import { FactList } from './FactList';
import { HostTurn } from './HostTurn';
import { Speech } from './Speech';
import { TurnBubble } from './TurnBubble';
import { UserTurn } from './UserTurn';

/** 토론 대화. 말한 순서대로 말풍선을 쌓고 맨 아래에 지금 말하려는 사람을 보여 준다 */
export function DebateConversation({ view }: { view: MeetingView }) {
  const { shown, chars } = useTyping(view.turns);
  // 앞사람의 말이 다 찍힌 뒤에 다음 사람이 입력하는 것으로 보여 준다
  const speaking = shown >= view.turns.length ? view.speaking : [];
  const firstClosing = view.turns.find((t) => t.kind === 'closing')?.id;
  const spoken = view.turns[shown - 1];
  return (
    <div className="grid gap-5">
      {/* 찍히는 글자를 조각조각 읽지 않게 다 찍힌 발언만 낭독기에 알린다 */}
      <p aria-live="polite" className="sr-only">
        {spoken && `${agentName(view, spoken.author)}: ${spoken.text}`}
      </p>
      {view.scores.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-xl leading-snug font-bold">후보와 점수</h2>
          <CandidateTable view={view} />
        </section>
      )}
      {view.turns.slice(0, shown + 1).map((turn, index) => (
        <Fragment key={turn.id}>
          {turn.id === firstClosing && (
            <h2 className="mt-4 border-t border-separator pt-5 text-xl leading-snug font-bold">
              마지막 입장
            </h2>
          )}
          <TurnRow view={view} turn={turn} chars={index < shown ? Infinity : chars} />
        </Fragment>
      ))}
      {shown >= view.turns.length && view.raising !== null && (
        <RaisedHands view={view} raising={view.raising} />
      )}
      {speaking.map((id) =>
        view.agents.some((a) => a.id === id) ? (
          <Speech key={id} view={view} author={id}>
            <Typing>{doing(view)}</Typing>
          </Speech>
        ) : (
          <Typing key={id} centered>
            {id === CHECKER_ID
              ? '결론을 떠받치는 주장을 웹에서 확인하고 있어요…'
              : `${agentName(view, id)}가 정리하고 있어요…`}
          </Typing>
        ),
      )}
    </div>
  );
}

function doing({ status, candidates }: MeetingView): string {
  if (status !== 'candidates') return '입력하고 있어요…';
  return candidates.length === 0 ? '후보를 생각하고 있어요…' : '후보를 채점하고 있어요…';
}

function TurnRow({ view, turn, chars }: { view: MeetingView; turn: Turn; chars: number }) {
  switch (turn.kind) {
    case 'host':
      return <HostTurn turn={turn} number={issueNumber(view.turns, turn)} chars={chars} />;
    case 'user':
      return <UserTurn text={turn.text} />;
    case 'check':
      return (
        <section className="grid gap-3 rounded-xl border border-separator bg-well px-4 py-3">
          <h2 className="font-bold text-accent">사실 확인</h2>
          <p>{turn.text}</p>
          {turn.facts.length > 0 && <FactList facts={turn.facts} />}
        </section>
      );
    case 'say':
    case 'closing':
      return <TurnBubble view={view} turn={turn} chars={chars} />;
  }
}

/** 발언권을 정하는 중. 손을 든 사람부터 이름이 나온다 */
function RaisedHands({ view, raising }: { view: MeetingView; raising: readonly string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Typing>{raising.length === 0 ? '누가 말할지 생각하고 있어요…' : '손을 들었어요'}</Typing>
      {raising.map((id) => (
        <span
          key={id}
          className={cn(
            'rounded-full border px-2.5 py-0.5 text-[13px]',
            toneOf(agentIndex(view, id)).bubble,
          )}
        >
          <span aria-hidden className="mr-1">
            ✋
          </span>
          {agentName(view, id)}
          <Waited count={waitedBefore(view.turns, undefined, id)} />
        </span>
      ))}
    </div>
  );
}

function Waited({ count }: { count: number }) {
  return count > 0 && <span className="ml-1 text-label-secondary">{count}번 기다림</span>;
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
