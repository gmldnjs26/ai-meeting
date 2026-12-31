'use client';

import { useLayoutEffect, useRef, useState } from 'react';

import { keepFollowing } from '../utils/follow';

/**
 * 회의가 진행되는 동안(`talking`) 대화가 늘면 맨 아래를 따라간다. 위로 올려 읽는 중이면 건드리지 않는다.
 * 회의가 끝나면 `following`은 끝난 순간의 값으로 남는다.
 */
export function useFollowScroll({ talking, visible }: { talking: boolean; visible: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const previousTop = useRef(0);
  const [following, setFollowing] = useState(true);

  useLayoutEffect(() => {
    const pane = ref.current;
    if (pane === null || !talking || !following || !visible) return;
    const follow = () => {
      pane.scrollTop = pane.scrollHeight;
    };
    follow();
    // 글자가 한 자씩 찍히므로 발언 수가 아니라 내용의 변화를 본다
    const observer = new MutationObserver(follow);
    observer.observe(pane, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [talking, following, visible]);

  function onScroll() {
    const pane = ref.current;
    if (pane === null) return;
    const { scrollTop: top, scrollHeight, clientHeight } = pane;
    const position = {
      top,
      previousTop: previousTop.current,
      gap: scrollHeight - top - clientHeight,
    };
    previousTop.current = top;
    if (talking) setFollowing(keepFollowing(following, position));
  }

  return { ref, onScroll, following, setFollowing };
}
