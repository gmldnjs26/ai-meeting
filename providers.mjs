import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const config = JSON.parse(readFileSync(new URL('./config.json', import.meta.url), 'utf8'));

// CLI는 에이전트라서 파일을 건드릴 수 있다. 빈 폴더에서 실행해 프로젝트와 분리한다.
const WORKSPACE = fileURLToPath(new URL('./.workspace', import.meta.url));
mkdirSync(WORKSPACE, { recursive: true });
const TIMEOUT_MS = config.timeoutSeconds * 1000;

function run(command, args, stdin = '') {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: WORKSPACE });
    let out = '';
    let err = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, TIMEOUT_MS);
    child.stdout.setEncoding('utf8').on('data', (d) => (out += d));
    child.stderr.setEncoding('utf8').on('data', (d) => (err += d));
    child.stdin.on('error', () => {}); // 프로세스가 먼저 끝나면 EPIPE가 난다. 원인은 close에서 알린다.
    child.on('error', (e) => {
      clearTimeout(timer);
      reject(new Error(`${command} 실행 실패: ${e.message}`));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) return reject(new Error(`${command} 응답 시간 초과 (${config.timeoutSeconds}초)`));
      let data;
      try {
        data = JSON.parse(out);
      } catch {
        return reject(new Error(`${command} 오류 (exit ${code}): ${(err || out).trim().slice(0, 300) || '출력 없음'}`));
      }
      resolve(data);
    });
    child.stdin.end(stdin);
  });
}

async function callClaude({ model, system, prompt, schema }) {
  const data = await run('claude', [
    '-p', '--model', model,
    '--tools', '', '--setting-sources', '', '--strict-mcp-config', '--no-session-persistence',
    '--system-prompt', system,
    '--output-format', 'json', '--json-schema', JSON.stringify(schema),
  ], prompt);
  if (data.is_error || !data.structured_output) throw new Error(`Claude 오류: ${String(data.result ?? data.subtype).slice(0, 300)}`);
  return data.structured_output;
}

async function callGemini({ model, system, prompt, schema }) {
  const text = `${system}\n\n도구나 파일을 쓰지 말고 요청한 JSON으로만 답한다.\n\n${prompt}`;
  const data = await run('agy', [
    `-p=${text}`, '--model', model, '--sandbox',
    '--print-timeout', `${config.timeoutSeconds}s`,
    '--output-format', 'json', '--json-schema', JSON.stringify(schema),
  ]);
  if (data.status !== 'SUCCESS' || !data.structured_output) {
    throw new Error(`Gemini 오류: ${String(data.error ?? data.response ?? data.status).slice(0, 300)}`);
  }
  return data.structured_output;
}

async function callMuse({ model, system, prompt, schema }) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
      response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema } },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`Muse 오류 (HTTP ${res.status}): ${body.slice(0, 300)}`);
  const content = JSON.parse(body).choices?.[0]?.message?.content;
  if (!content) throw new Error(`Muse 응답이 비어 있음: ${body.slice(0, 300)}`);
  return JSON.parse(content);
}

export const providers = {
  claude: { name: 'Claude', call: callClaude, available: () => true },
  gemini: { name: 'Gemini', call: callGemini, available: () => true },
  muse: { name: 'Muse', call: callMuse, available: () => Boolean(process.env.OPENROUTER_API_KEY) },
};
