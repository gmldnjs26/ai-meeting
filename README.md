# AI 회의실

Claude, Gemini, Muse가 아이디어 회의를 하고 기획안 한 장을 만드는 로컬 웹앱. Next.js로 만들었다.

## 실행

Node.js 22.13 이상이 필요하다. PDF와 Word 파일을 읽는 기능은 macOS에서만 동작한다.

```sh
npm install
npm run build
npm start
```

브라우저에서 http://localhost:4545 를 연다. 끌 때는 터미널에서 Ctrl+C를 누른다. 코드를 고치면서 볼 때는 `npm run dev`를 쓴다.

## 모델 연결

- Claude: 로그인된 `claude` CLI
- Gemini: 로그인된 `agy` CLI
- Muse: OpenRouter API. 환경 변수 `OPENROUTER_API_KEY`가 있을 때만 참가한다.

고를 수 있는 모델 목록, 제한 시간, 정리 담당 모델은 `config.json`에서 바꾸고 서버를 다시 켠다.

## 참가자와 자료

- 참가자는 2~5명이다. 이름, 모델, 시스템 프롬프트를 정하면 `data/agents.json`에 자동 저장된다. 같은 모델을 여러 명으로 써도 된다.
- 자료는 붙여 넣거나 파일(PDF, Word, 텍스트, CSV 등)로 넣는다. 합쳐서 10만 자까지다. 스캔한 이미지 PDF는 읽지 못한다.
- 자료는 참가하는 모든 AI 회사로 전송된다.

## 저장 위치

회의마다 `data/<id>.json`(전체 기록)과 `data/<id>.md`(기획안)가 생긴다.

CLI가 개인 계정으로 동작하므로 서버는 `127.0.0.1`에만 연다. 외부에 공개하지 않는다.

## 구조

폴더 구조와 규칙은 [CLAUDE.md](CLAUDE.md)에 있다.
