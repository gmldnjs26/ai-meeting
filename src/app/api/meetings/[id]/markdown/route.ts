import { errorResponse, respond } from '@/server/http';
import { markdownFileName, toMarkdown } from '@/server/meetings/markdown';
import { findMeeting } from '@/server/meetings/store';

export const GET = (_: Request, { params }: RouteContext<'/api/meetings/[id]/markdown'>) =>
  respond(async () => {
    const meeting = findMeeting((await params).id);
    if (meeting?.result === undefined) return errorResponse('아직 결과가 없어요.', 404);
    const fileName = encodeURIComponent(markdownFileName(meeting, meeting.result));
    return new Response(toMarkdown(meeting, meeting.result), {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename*=UTF-8''${fileName}`,
      },
    });
  });
