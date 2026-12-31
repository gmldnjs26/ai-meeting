import { errorResponse, readJson, respond } from '@/server/http';
import { retryMeeting } from '@/server/meetings/engine';
import { findMeeting } from '@/server/meetings/store';

export const POST = (request: Request, { params }: RouteContext<'/api/meetings/[id]/retry'>) =>
  respond(async () => {
    const meeting = findMeeting((await params).id);
    if (meeting === undefined) return errorResponse('찾을 수 없어요.', 404);
    await readJson(request); // 본문은 쓰지 않는다. Content-Type 검사 때문에 읽는다 (server/http.ts)
    retryMeeting(meeting);
    return Response.json({ ok: true }, { status: 202 });
  });
