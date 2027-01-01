import { readJson, respond } from '@/server/http';
import { askQuestions } from '@/server/meetings/questions';

export const dynamic = 'force-dynamic';

export const POST = (request: Request) =>
  respond(async () => Response.json(await askQuestions(await readJson(request))));
