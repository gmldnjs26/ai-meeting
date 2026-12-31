import { errorResponse, readJson, respond } from '@/server/http';
import { sayAsUser } from '@/server/meetings/engine';
import { findMeeting } from '@/server/meetings/store';

export const POST = (request: Request, { params }: RouteContext<'/api/meetings/[id]/say'>) =>
  respond(async () => {
    const meeting = findMeeting((await params).id);
    if (meeting === undefined) return errorResponse('찾을 수 없어요.', 404);
    sayAsUser(meeting, await readJson(request));
    return Response.json({ ok: true }, { status: 202 });
  });
