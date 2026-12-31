'use client';

import { useLayoutEffect, useRef } from 'react';

import type { MeetingView } from '@/api/schema';

const NEAR_BOTTOM_PX = 80;

/**
 * 대화가 늘면 맨 아래를 따라간다. 위로 올려 읽는 중이면 건드리지 않는다.
 * 고르기 · 결과 화면으로 바뀌면 맨 위부터 보여 준다.
 */
export function useFollowScroll({ status, messages }: MeetingView) {
  const ref = useRef<HTMLElement>(null);
  const following = useRef(true);
  const talking = status !== 'pick' && status !== 'done';

  useLayoutEffect(() => {
    const pane = ref.current;
    if (pane === null) return;
    if (!talking) {
      pane.scrollTop = 0;
      following.current = true;
    } else if (following.current) {
      pane.scrollTop = pane.scrollHeight;
    }
  }, [talking, status, messages.length]);

  function onScroll() {
    const pane = ref.current;
    if (pane === null || !talking) return;
    following.current = pane.scrollHeight - pane.scrollTop - pane.clientHeight < NEAR_BOTTOM_PX;
  }

  return { ref, onScroll };
}
