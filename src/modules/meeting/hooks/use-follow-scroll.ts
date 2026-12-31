'use client';

import { useLayoutEffect, useRef } from 'react';

import type { MeetingView } from '@/api/schema';

const NEAR_BOTTOM_PX = 80;

/**
 * 대화가 늘면 맨 아래를 따라간다. 위로 올려 읽는 중이면 건드리지 않는다.
 * 결과 화면으로 바뀌면 맨 위부터 보여 준다.
 */
export function useFollowScroll({ status }: MeetingView) {
  const ref = useRef<HTMLElement>(null);
  const following = useRef(true);
  const talking = status !== 'done';

  useLayoutEffect(() => {
    const pane = ref.current;
    if (pane === null) return;
    following.current = true;
    if (!talking) {
      pane.scrollTop = 0;
      return;
    }
    const follow = () => {
      if (following.current) pane.scrollTop = pane.scrollHeight;
    };
    follow();
    // 글자가 한 자씩 찍히므로 발언 수가 아니라 내용의 변화를 본다
    const observer = new MutationObserver(follow);
    observer.observe(pane, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [talking]);

  function onScroll() {
    const pane = ref.current;
    if (pane === null || !talking) return;
    following.current = pane.scrollHeight - pane.scrollTop - pane.clientHeight < NEAR_BOTTOM_PX;
  }

  return { ref, onScroll };
}
