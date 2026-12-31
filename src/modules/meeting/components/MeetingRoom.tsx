'use client';

import type { MeetingView } from '@/api/schema';
import { Panes } from '@/modules/_common/components/Panes';
import { ErrorText } from '@/modules/_common/components/Text';

import { useFollowScroll } from '../hooks/use-follow-scroll';
import { useMeetingStream } from '../hooks/use-meeting-stream';
import { Conversation, Transcript } from './Conversation';
import { FailureCard } from './FailureCard';
import { MemberList } from './MemberList';
import { PickForm } from './PickForm';
import { PlanView } from './PlanView';
import { ProgressPanel } from './ProgressPanel';

/** 회의 화면. 진행 상황을 받아 왼쪽(단계 · 참가자)과 오른쪽(대화 · 고르기 · 기획안)을 함께 그린다 */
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
  if (view.result !== undefined) {
    return (
      <>
        <PlanView id={view.id} plan={view.result} />
        <Transcript view={view} />
      </>
    );
  }
  if (view.status === 'pick') {
    return (
      <>
        <PickForm view={view} />
        <Transcript view={view} />
      </>
    );
  }
  return (
    <>
      <Conversation view={view} />
      {view.status === 'summarize' && (
        <p className="mt-7 text-center text-[13px] text-label-secondary motion-safe:animate-pulse">
          서기가 기획안을 정리하고 있어요…
        </p>
      )}
      {view.status === 'error' && <FailureCard id={view.id} errors={view.errors} />}
    </>
  );
}
