'use client';

import { useEffect, useState } from 'react';

import type { Turn } from '@/api/schema';

import { advanceTyping, CHARS_PER_SECOND, type TypingState } from '../utils/typing';

const TICK_MS = 40;

/**
 * 새로 온 발언을 한 글자씩 찍는다. 화면을 열 때 이미 있던 발언은 바로 보여 준다.
 * 서버는 완성된 발언을 한 번에 보내므로 찍는 것은 화면에서만 일어난다.
 */
export function useTyping(turns: readonly Turn[]): TypingState {
  const [state, setState] = useState<TypingState>({ shown: turns.length, chars: 0 });
  const waiting = state.shown < turns.length;

  useEffect(() => {
    if (!waiting) return;
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const amount = instant ? Infinity : ((now - last) / 1000) * CHARS_PER_SECOND;
      last = now;
      setState((current) => advanceTyping(current, turns, amount));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [waiting, turns]);

  return state;
}
