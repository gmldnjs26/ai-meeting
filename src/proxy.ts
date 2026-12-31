import { type NextRequest, NextResponse } from 'next/server';

/**
 * 이 앱은 내 Mac에서만 쓴다. 다른 도메인을 127.0.0.1로 돌려(DNS rebinding) 회의 내용을 읽으려는 요청을 막는다.
 * 서버 자체도 `-H 127.0.0.1`로만 연다 (package.json).
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get('host')?.replace(/:\d+$/, '');
  if (host === 'localhost' || host === '127.0.0.1') return NextResponse.next();
  return NextResponse.json({ error: '허용하지 않은 주소예요.' }, { status: 403 });
}
