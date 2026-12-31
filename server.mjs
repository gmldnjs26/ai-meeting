import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { config, providers } from './providers.mjs';
import { InputError } from './errors.mjs';
import { extractText } from './extract.mjs';
import { createMeeting, getMeeting, listMeetings, loadAgents, markdownOf, pickIdeas, retry, saveAgents, subscribe, viewOf } from './meeting.mjs';

const port = Number(process.env.PORT) || config.port;
const HOSTS = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);
const page = new URL('./public/index.html', import.meta.url);

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readBody(req, type, limit) {
  // 이 형식만 받으면 다른 웹사이트가 이 서버로 몰래 요청을 보내지 못한다 (CORS preflight에서 막힌다).
  if (!req.headers['content-type']?.startsWith(type)) throw new InputError(`${type} 요청만 받아요.`);
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new InputError(`${limit / 1024 / 1024}MB를 넘는 파일이나 요청은 받을 수 없어요.`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(req) {
  const body = await readBody(req, 'application/json', 2 * 1024 * 1024);
  try {
    return JSON.parse(body.toString('utf8')) ?? {};
  } catch {
    throw new InputError('JSON 형식이 잘못됐어요.');
  }
}

async function handle(req, res) {
  if (!HOSTS.has(req.headers.host)) return json(res, 403, { error: '허용하지 않은 주소예요.' });
  const { pathname, searchParams } = new URL(req.url, `http://localhost:${port}`);
  const route = `${req.method} ${pathname}`;

  if (route === 'GET /') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
    });
    return res.end(readFileSync(page));
  }
  if (route === 'GET /api/models') {
    return json(res, 200, Object.entries(providers).map(([id, p]) => ({ id, name: p.name, models: config.models[id], available: p.available() })));
  }
  if (route === 'GET /api/meetings') return json(res, 200, listMeetings());
  if (route === 'POST /api/meetings') return json(res, 201, viewOf(createMeeting(await readJson(req))));
  if (route === 'GET /api/agents') return json(res, 200, loadAgents());
  if (route === 'POST /api/agents') { saveAgents(await readJson(req)); return json(res, 200, { ok: true }); }
  if (route === 'POST /api/extract') {
    const name = (searchParams.get('name') ?? '').slice(0, 200);
    return json(res, 200, { name, text: await extractText(name, await readBody(req, 'application/octet-stream', 20 * 1024 * 1024)) });
  }

  const match = pathname.match(/^\/api\/meetings\/([0-9a-f-]{36})(?:\/(events|pick|retry|markdown))?$/);
  const m = match && getMeeting(match[1]);
  if (!m) return json(res, 404, { error: '찾을 수 없어요.' });
  const action = `${req.method} ${match[2] ?? ''}`;

  if (action === 'GET ') return json(res, 200, viewOf(m));
  if (action === 'GET events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);
    send(viewOf(m));
    const stop = subscribe(m.id, send);
    const ping = setInterval(() => res.write(': ping\n\n'), 25000);
    res.on('close', () => { stop(); clearInterval(ping); });
    return;
  }
  if (action === 'GET markdown') {
    const text = markdownOf(m);
    if (!text) return json(res, 404, { error: '아직 결과가 없어요.' });
    res.writeHead(200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(`${m.createdAt.slice(0, 10)} ${m.result.title.replace(/[\\/:*?"<>|\n]/g, ' ')}.md`)}`,
    });
    return res.end(text);
  }
  if (action === 'POST pick') { pickIdeas(m, await readJson(req)); return json(res, 202, { ok: true }); }
  if (action === 'POST retry') { await readJson(req); retry(m); return json(res, 202, { ok: true }); }
  return json(res, 405, { error: '지원하지 않는 요청이에요.' });
}

createServer((req, res) => {
  handle(req, res).catch((e) => {
    if (!(e instanceof InputError)) console.error(e);
    if (res.headersSent) return res.end();
    json(res, e instanceof InputError ? 400 : 500, { error: e instanceof InputError ? e.message : '서버 오류가 났어요. 터미널을 확인하세요.' });
  });
}).listen(port, '127.0.0.1', () => console.log(`AI 회의실: http://localhost:${port}`));
