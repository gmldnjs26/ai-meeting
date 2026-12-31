import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { dataDir } from './config';

/** 쓰다가 꺼져도 반쪽 파일이 남지 않게 임시 파일에 쓰고 바꿔 끼운다 */
export function writeData(name: string, text: string) {
  mkdirSync(dataDir(), { recursive: true });
  const path = join(dataDir(), name);
  writeFileSync(`${path}.tmp`, text);
  renameSync(`${path}.tmp`, path);
}
