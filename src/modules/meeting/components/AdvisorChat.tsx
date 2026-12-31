'use client';

import { useMemo } from 'react';

import { ADVISOR_ID, type MeetingView, USER_ID } from '@/api/schema';
import { cn } from '@/lib/cn';
import { Button } from '@/modules/_common/components/Button';
import { ErrorText, Hint } from '@/modules/_common/components/Text';

import { useFollowScroll } from '../hooks/use-follow-scroll';
import { useAskAdvisor } from '../hooks/use-meeting-actions';
import { useTyping } from '../hooks/use-typing';
import type { Spoken } from '../utils/typing';
import { Composer } from './Composer';
import { Scroller } from './Scroller';
import { UserTurn } from './UserTurn';

interface Props {
  view: MeetingView;
  onView: (view: MeetingView) => void;
  disconnected: boolean;
  visible: boolean;
}

/** 끝난 회의를 모두 읽은 Opus와 기획안을 두고 이야기한다. 다른 탭을 봐도 쓰던 글이 남게 숨기기만 한다 */
export function AdvisorChat({ view, onView, disconnected, visible }: Props) {
  const { chat, chatting, chatError } = view;
  const { ref, onScroll } = useFollowScroll({ talking: true, visible });
  const ask = useAskAdvisor(view.id, onView);
  const spoken = useMemo(
    () =>
      chat.map(({ author, text }): Spoken => ({
        kind: author === USER_ID ? 'user' : 'say',
        text,
        issue: null,
        settled: null,
      })),
    [chat],
  );
  const { shown, chars } = useTyping(spoken);
  const answered = chat.slice(0, shown).findLast((m) => m.author === ADVISOR_ID);

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', !visible && 'hidden')}>
      <Scroller label="Opus와 상의" ref={ref} onScroll={onScroll}>
        <div className="grid gap-5">
          <Hint>
            Opus가 주제, 자료, 토론 전체와 기획안을 읽고 답해요. 웹 검색은 못 해요. 여기서 나눈
            이야기는 저장되지만 기획안은 바뀌지 않아요.
          </Hint>
          <p aria-live="polite" className="sr-only">
            {answered?.text}
          </p>
          {chat.slice(0, shown + 1).map(({ id, author, text }, index) =>
            author === USER_ID ? (
              <UserTurn key={id} text={text} />
            ) : (
              <article key={id}>
                <h3 className="mb-1.5 leading-snug font-bold text-accent">Opus</h3>
                <p className="whitespace-pre-wrap">{index < shown ? text : text.slice(0, chars)}</p>
              </article>
            ),
          )}
          {chatting && (
            <p role="status" className="text-[13px] text-label-secondary motion-safe:animate-pulse">
              {disconnected
                ? '서버와 연결이 끊겼어요. 다시 연결하고 있어요…'
                : 'Opus가 답을 쓰고 있어요…'}
            </p>
          )}
          {chatError !== null && (
            <div className="grid justify-items-start gap-2">
              <ErrorText>{`답을 받지 못했어요. ${chatError}`}</ErrorText>
              <Button disabled={ask.isPending} onClick={() => ask.mutate(null)}>
                다시 묻기
              </Button>
            </div>
          )}
        </div>
      </Scroller>
      <footer className="border-t border-separator bg-surface-popover">
        <Composer
          label="Opus에게 묻기"
          placeholder="기획안을 두고 무엇이든 물어보세요"
          error={ask.error?.message}
          busy={chatting || ask.isPending}
          onSend={(text, clear) => ask.mutate(text, { onSuccess: clear })}
        />
      </footer>
    </div>
  );
}
