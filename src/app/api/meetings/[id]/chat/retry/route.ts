import { errorResponse, readJson, respond } from '@/server/http';
import { retryAdvisor } from '@/server/meetings/advisor';
import { findMeeting, viewOf } from '@/server/meetings/store';

export const POST = (request: Request, { params }: RouteContext<'/api/meetings/[id]/chat/retry'>) =>
  respond(async () => {
    const meeting = findMeeting((await params).id);
    if (meeting === undefined) return errorResponse('찾을 수 없어요.', 404);
    await readJson(request); // Content-Type 검사 (CSRF)
    retryAdvisor(meeting);
    return Response.json(viewOf(meeting), { status: 202 });
  });
