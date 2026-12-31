import { errorResponse, readJson, respond } from '@/server/http';
import { pickIdeas } from '@/server/meetings/engine';
import { findMeeting } from '@/server/meetings/store';

export const POST = (request: Request, { params }: RouteContext<'/api/meetings/[id]/pick'>) =>
  respond(async () => {
    const meeting = findMeeting((await params).id);
    if (meeting === undefined) return errorResponse('찾을 수 없어요.', 404);
    pickIdeas(meeting, await readJson(request));
    return Response.json({ ok: true }, { status: 202 });
  });
