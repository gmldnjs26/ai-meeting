import { ZodError } from 'zod';

import { InputError } from './errors';

const MB = 1024 * 1024;

export const errorResponse = (error: string, status: number) =>
  Response.json({ error }, { status });

/** 라우트 핸들러 공통 오류 처리. 입력 문제는 400과 문구로, 나머지는 로그를 남기고 500으로 */
export async function respond(run: () => Response | Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof InputError) return errorResponse(error.message, 400);
    if (error instanceof ZodError) {
      return errorResponse(error.issues[0]?.message ?? '입력이 잘못됐어요.', 400);
    }
    console.error(error);
    return errorResponse('서버 오류가 났어요. 터미널을 확인하세요.', 500);
  }
}

/**
 * 정해진 Content-Type만 받는다. 다른 웹사이트가 이 서버로 몰래 요청을 보내면
 * 단순 요청이 되지 못해 CORS preflight에서 막힌다.
 */
export async function readBody(request: Request, type: string, limitMb: number): Promise<Buffer> {
  if (!request.headers.get('content-type')?.startsWith(type)) {
    throw new InputError(`${type} 요청만 받아요.`);
  }
  const tooLarge = () => new InputError(`${limitMb}MB를 넘는 파일이나 요청은 받을 수 없어요.`);
  if (Number(request.headers.get('content-length')) > limitMb * MB) throw tooLarge();
  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > limitMb * MB) throw tooLarge();
  return body;
}

export async function readJson(request: Request): Promise<unknown> {
  const body = await readBody(request, 'application/json', 2);
  try {
    return JSON.parse(body.toString('utf8'));
  } catch {
    throw new InputError('JSON 형식이 잘못됐어요.');
  }
}
