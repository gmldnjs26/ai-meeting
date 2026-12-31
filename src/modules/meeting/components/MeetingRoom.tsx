'use client';

import { useState } from 'react';

import type { MeetingView } from '@/api/schema';
import { cn } from '@/lib/cn';
import { Button } from '@/modules/_common/components/Button';

import { useFollowScroll } from '../hooks/use-follow-scroll';
import { useMeetingStream } from '../hooks/use-meeting-stream';
import { useMeetingTitle } from '../hooks/use-meeting-title';
import { AdvisorChat } from './AdvisorChat';
import { CostPanel } from './CostPanel';
import { DebateComposer } from './DebateComposer';
import { DebateConversation } from './DebateConversation';
import { FailureCard } from './FailureCard';
import { LegacyConversation } from './LegacyConversation';
import { MemberList } from './MemberList';
import { PlanView } from './PlanView';
import { ProgressPanel } from './ProgressPanel';
import { Scroller } from './Scroller';
import { StageTabs, type Tab } from './StageTabs';
import { StatusLine } from './StatusLine';

/**
 * 회의 화면. 왼쪽은 진행 상황, 오른쪽은 대화와 기획안이다. 좁은 화면에서는 셋을 탭으로 오간다.
 * 숨긴 대화도 그대로 둔다 — 지우면 글자가 찍히던 자리와 읽던 위치를 잃는다.
 */
export function MeetingRoom({ initial }: { initial: MeetingView }) {
  const { view, setView, disconnected } = useMeetingStream(initial);
  useMeetingTitle(view);
  const [chosen, setChosen] = useState<Tab | null>(null);
  const [paneHidden, setPaneHidden] = useState(false);
  const talking = view.status !== 'done';
  const { ref, onScroll, following, setFollowing } = useFollowScroll({
    talking,
    visible: !paneHidden,
  });

  const { result } = view;
  // 끝나는 순간 맨 아래를 보고 있었으면 기획안으로 넘기고, 위를 읽고 있었으면 그대로 둔다
  const tab = chosen ?? (result !== undefined && following ? 'plan' : 'talk');
  const open = (view.status === 'debate' || view.status === 'paused') && !view.finishRequested;

  function select(next: Tab) {
    setPaneHidden(next !== 'talk');
    setChosen(next === 'talk' && result === undefined ? null : next);
  }

  function showIssue(number: number) {
    select('talk');
    setFollowing(false);
    // 탭이 바뀐 뒤에 옮긴다
    requestAnimationFrame(() => document.getElementById(`issue-${number}`)?.scrollIntoView());
  }

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-x-4 p-3 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[400px_minmax(0,1fr)] lg:p-4">
      <StageTabs tab={tab} hasPlan={result !== undefined} onSelect={select} />
      <aside
        aria-label="회의 정보"
        className={cn(
          'relative row-start-2 content-start gap-4 overflow-auto lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:grid',
          tab === 'info' ? 'grid' : 'hidden',
        )}
      >
        <ProgressPanel view={view} onIssue={showIssue} />
        <MemberList agents={view.agents} />
        <CostPanel view={view} />
      </aside>
      <main
        className={cn(
          'row-start-2 min-h-0 flex-col overflow-hidden rounded-xl border border-separator bg-surface lg:col-start-2 lg:flex',
          tab === 'info' ? 'hidden' : 'flex',
        )}
      >
        {result !== undefined && (
          <Scroller label="기획안" hidden={tab === 'talk' || tab === 'ask'}>
            <PlanView id={view.id} plan={result} />
          </Scroller>
        )}
        <Scroller
          label="대화"
          hidden={tab === 'plan' || tab === 'ask' || (tab === 'info' && result !== undefined)}
          ref={ref}
          onScroll={onScroll}
        >
          {view.messages.length > 0 ? (
            <LegacyConversation view={view} />
          ) : (
            <DebateConversation view={view} />
          )}
          {view.status === 'error' && (
            <FailureCard
              id={view.id}
              errors={view.errors}
              canRetry={view.failedPhase !== undefined}
            />
          )}
        </Scroller>
        {result !== undefined && (
          <AdvisorChat
            view={view}
            onView={setView}
            disconnected={disconnected}
            visible={tab === 'ask'}
          />
        )}
        {tab === 'talk' && !following && chosen === null && (
          <div className="relative">
            <Button
              variant="primary"
              className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full shadow-lg"
              onClick={() => (result === undefined ? setFollowing(true) : select('plan'))}
            >
              {result === undefined ? '↓ 지금 발언으로' : '기획안이 나왔어요 · 보기'}
            </Button>
          </div>
        )}
        {talking && (
          <footer className="border-separator bg-surface-popover not-empty:border-t">
            <StatusLine view={view} disconnected={disconnected} />
            {open && <DebateComposer view={view} />}
          </footer>
        )}
      </main>
    </div>
  );
}
