'use client';

import type { MeetingView } from '@/api/schema';
import { Panes } from '@/modules/_common/components/Panes';
import { ErrorText } from '@/modules/_common/components/Text';

import { useFollowScroll } from '../hooks/use-follow-scroll';
import { useMeetingStream } from '../hooks/use-meeting-stream';
import { CostPanel } from './CostPanel';
import { DebateComposer } from './DebateComposer';
import { DebateConversation } from './DebateConversation';
import { FailureCard } from './FailureCard';
import { LegacyConversation } from './LegacyConversation';
import { MemberList } from './MemberList';
import { PlanView } from './PlanView';
import { ProgressPanel } from './ProgressPanel';

/** 회의 화면. 진행 상황을 받아 왼쪽(단계 · 참가자)과 오른쪽(대화 · 기획안)을 함께 그린다 */
export function MeetingRoom({ initial }: { initial: MeetingView }) {
  const { view, disconnected } = useMeetingStream(initial);
  const scroll = useFollowScroll(view);

  return (
    <Panes
      mainRef={scroll.ref}
      onMainScroll={scroll.onScroll}
      side={
        <>
          <ProgressPanel view={view} />
          <CostPanel view={view} />
          <MemberList agents={view.agents} />
          {disconnected && <ErrorText>서버와 연결이 끊겼어요. 다시 연결하고 있어요…</ErrorText>}
        </>
      }
    >
      <Stage view={view} />
    </Panes>
  );
}

function Stage({ view }: { view: MeetingView }) {
  const talk =
    view.messages.length > 0 ? (
      <LegacyConversation view={view} />
    ) : (
      <DebateConversation view={view} />
    );
  if (view.result !== undefined) {
    return (
      <>
        <PlanView id={view.id} plan={view.result} />
        <details className="group mt-7 border-t border-separator pt-4">
          <summary className="py-1 group-open:mb-4">전체 대화 보기</summary>
          {talk}
        </details>
      </>
    );
  }
  const open = (view.status === 'debate' || view.status === 'paused') && !view.finishRequested;
  return (
    <>
      {talk}
      {view.status === 'error' && (
        <FailureCard id={view.id} errors={view.errors} canRetry={view.failedPhase !== undefined} />
      )}
      {open && <DebateComposer view={view} />}
    </>
  );
}
