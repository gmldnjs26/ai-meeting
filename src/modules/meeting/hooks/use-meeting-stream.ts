'use client';

import { useEffect, useState } from 'react';

import { type MeetingView, meetingViewSchema } from '@/api/schema';

/** 회의 진행을 SSE로 받는다. 연결이 끊기면 브라우저가 다시 잇고, 서버는 그때의 상태부터 보낸다 */
export function useMeetingStream(initial: MeetingView) {
  const [view, setView] = useState(initial);
  const [disconnected, setDisconnected] = useState(false);
  const { id } = initial;
  // 끝난 회의는 상의의 답을 기다리는 동안만 다시 잇는다
  const finished = view.status === 'done' && !view.chatting;

  useEffect(() => {
    if (finished) return;
    const source = new EventSource(`/api/meetings/${id}/events`);
    source.onmessage = (event: MessageEvent<string>) => {
      setDisconnected(false);
      const parsed = meetingViewSchema.safeParse(JSON.parse(event.data));
      if (parsed.success) setView(parsed.data);
      else console.error('[meeting] 서버가 보낸 회의의 형태가 맞지 않는다', parsed.error);
    };
    source.onerror = () => setDisconnected(true);
    return () => source.close();
  }, [id, finished]);

  return { view, setView, disconnected: disconnected && !finished };
}
