import { errorResponse, readJson, respond } from '@/server/http';
import { askAdvisor } from '@/server/meetings/advisor';
import { findMeeting, viewOf } from '@/server/meetings/store';

export const POST = (request: Request, { params }: RouteContext<'/api/meetings/[id]/chat'>) =>
  respond(async () => {
    const meeting = findMeeting((await params).id);
    if (meeting === undefined) return errorResponse('찾을 수 없어요.', 404);
    askAdvisor(meeting, await readJson(request));
    return Response.json(viewOf(meeting), { status: 202 });
  });
