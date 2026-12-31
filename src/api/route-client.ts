import { errorSchema } from './schema';

/**
 * 브라우저 → `app/api/*` 라우트 핸들러. 응답은 `unknown`으로 돌려준다 — 파싱은 부르는 훅이 `schema.ts`로 한다.
 * 실패하면 서버가 준 안내 문구를 그대로 던진다. 화면은 `error.message`를 보여 준다.
 */
async function request(path: `/api/${string}`, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, init).catch(() => {
    throw new Error('서버에 연결하지 못했어요. 서버가 켜져 있는지 확인하세요.');
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = errorSchema.safeParse(body);
    throw new Error(parsed.success ? parsed.data.error : `요청이 실패했어요 (${response.status}).`);
  }
  return body;
}

export const getRoute = (path: `/api/${string}`) => request(path);

export const postRoute = (path: `/api/${string}`, body: unknown = {}) =>
  request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const postFile = (path: `/api/${string}`, file: File) =>
  request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: file,
  });
