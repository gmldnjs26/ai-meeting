import type { Material } from '@/api/schema';
import { readBody, respond } from '@/server/http';
import { extractText } from '@/server/materials/extract';

/** 파일 하나를 글자로 바꿔 돌려준다. 저장하지 않는다 — 회의를 시작할 때 함께 온다 */
export const POST = (request: Request) =>
  respond(async () => {
    const name = (new URL(request.url).searchParams.get('name') ?? '').slice(0, 200);
    const text = await extractText(name, await readBody(request, 'application/octet-stream', 20));
    return Response.json({ name, text } satisfies Material);
  });
