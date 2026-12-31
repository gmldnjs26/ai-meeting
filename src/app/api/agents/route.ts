import { saveAgents } from '@/server/agents';
import { readJson, respond } from '@/server/http';

export const POST = (request: Request) =>
  respond(async () => {
    saveAgents(await readJson(request));
    return Response.json({ ok: true });
  });
