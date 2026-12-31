<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AI 회의실

여러 AI가 회의를 하고 기획안을 만드는 **로컬 전용** Next.js 앱. 화면 구조는 chiikawa-goods의 `fe/`를 따른다. 다른 점은 백엔드가 따로 없어 `src/server/`가 있고, 한국어만 써서 `[lang]`이 없다는 것이다.

명령: `npm run dev` · `build` · `start` · `lint` · `typecheck` · `test`

## 1. 폴더

```
src/
  proxy.ts        Host 검사
  app/            라우트. 데이터를 읽고 화면을 조립만 한다. app/api/*는 server/를 부르는 얇은 층
  modules/
    _common/components    도메인을 모르는 UI
    agent/                참가자 설정
    material/             회의 자료
    meeting/              주제 입력 · 진행 · 고르기 · 기획안
      {components,hooks,utils,consts}
  store/          브라우저에만 있는 값 (zustand). create는 여기서만 부른다
  api/            schema.ts(zod, 유일한 타입 출처) · route-client.ts · query-keys.ts
  lib/            외부 패키지 래퍼
  server/         서버 전용. 회의 진행(meetings/) · 모델 호출(providers/) · 파일 읽기(materials/)
```

## 2. 의존 방향

- `app → modules/<도메인>/components → store → modules/<도메인>의 순수함수 → modules/_common → api · lib`
- 도메인끼리는 `meeting → agent · material`만 허용한다.
- `server/`는 `app/`에서만 부른다. `modules/`와 `store/`에서 import하지 않는다.
- 같은 모듈 안은 상대 경로, 밖은 `@/`. `../../`는 쓰지 않는다.

## 3. 컴포넌트와 스타일

- 서버 컴포넌트가 기본이다. `'use client'`는 `page.tsx`와 `layout.tsx`에 붙이지 않는다.
- 색은 `globals.css`의 시맨틱 토큰만 쓴다. 컴포넌트에 hex를 쓰지 않는다.
- 버튼과 입력 칸의 높이는 40px, 패널 여백은 `Panel.tsx`에서만 정한다.
- 모델의 답변은 텍스트로만 그린다. `dangerouslySetInnerHTML`을 쓰지 않는다.

## 4. 데이터와 테스트

- 경계(요청 · 응답 · 디스크 · 모델 답변)에서 zod로 파싱한다. `any`를 쓰지 않는다.
- 서버에 저장하는 값은 TanStack Query, 작성 중인 주제와 자료는 zustand, 회의 진행은 SSE(`use-meeting-stream.ts`)다.
- 요청 하나에 훅 하나. 도메인의 `hooks/use-*.ts`에 둔다. 키는 `query-keys.ts`에서만 만든다.
- 판단 로직은 순수함수로 빼고 옆에 `*.spec.ts`를 둔다. 컴포넌트 테스트는 두지 않는다.
- 저장 형식을 바꾸면 `server/meetings/restore.ts`에서 옛 회의를 읽을 수 있게 한다.

## 5. 보안

- 서버는 `127.0.0.1`에만 연다. `proxy.ts`가 다른 Host를 막고 `server/http.ts`가 Content-Type을 검사한다(CSRF). 둘 다 지우지 않는다.
- `data/`에는 개인 회의 기록이 있다. 커밋하지 않는다.
