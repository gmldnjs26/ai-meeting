import { readJson, respond } from '@/server/http';
import { createMeeting } from '@/server/meetings/engine';
import { listMeetings, viewOf } from '@/server/meetings/store';

export const dynamic = 'force-dynamic';

export const GET = () => respond(() => Response.json(listMeetings()));

export const POST = (request: Request) =>
  respond(async () =>
    Response.json(viewOf(createMeeting(await readJson(request))), { status: 201 }),
  );
