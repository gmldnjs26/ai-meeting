import type { MeetingView } from '@/api/schema';
import { errorResponse, respond } from '@/server/http';
import { findMeeting, subscribe, viewOf } from '@/server/meetings/store';

/** 회의가 바뀔 때마다 전체 상태를 보낸다 (SSE). 처음 연결하면 지금 상태부터 보낸다 */
export const GET = (request: Request, { params }: RouteContext<'/api/meetings/[id]/events'>) =>
  respond(async () => {
    const meeting = findMeeting((await params).id);
    if (meeting === undefined) return errorResponse('찾을 수 없어요.', 404);

    const encoder = new TextEncoder();
    let close = () => {};
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const send = (text: string) => controller.enqueue(encoder.encode(text));
        const sendView = (view: MeetingView) => send(`data: ${JSON.stringify(view)}\n\n`);
        const unsubscribe = subscribe(meeting.id, {
          send: sendView,
          end: () => {
            close();
            controller.close();
          },
        });
        const ping = setInterval(() => send(': ping\n\n'), 25_000);
        let closed = false;
        close = () => {
          if (closed) return;
          closed = true;
          unsubscribe();
          clearInterval(ping);
        };
        request.signal.addEventListener('abort', close);
        sendView(viewOf(meeting));
      },
      cancel: () => close(),
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        // no-transform — Next의 gzip이 이벤트를 모아 두지 않게 한다
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  });
