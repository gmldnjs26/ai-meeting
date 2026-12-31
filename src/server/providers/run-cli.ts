import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

import { config, workspaceDir } from '../config';

/** CLI는 에이전트라서 파일을 건드릴 수 있다. 빈 폴더에서 실행해 프로젝트와 분리한다 */
export function runCli(command: string, args: string[], stdin = ''): Promise<unknown> {
  mkdirSync(workspaceDir(), { recursive: true });
  const { timeoutSeconds } = config();

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: workspaceDir() });
    let out = '';
    let err = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutSeconds * 1000);

    child.stdout.setEncoding('utf8').on('data', (chunk: string) => (out += chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => (err += chunk));
    // 프로세스가 먼저 끝나면 EPIPE가 난다. 원인은 close에서 알린다
    child.stdin.on('error', () => {});
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(new Error(`${command} 실행 실패: ${error.message}`));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) {
        reject(new Error(`${command} 응답 시간 초과 (${timeoutSeconds}초)`));
        return;
      }
      try {
        resolve(JSON.parse(out));
      } catch {
        const detail = (err || out).trim().slice(0, 300) || '출력 없음';
        reject(new Error(`${command} 오류 (exit ${code}): ${detail}`));
      }
    });
    child.stdin.end(stdin);
  });
}
