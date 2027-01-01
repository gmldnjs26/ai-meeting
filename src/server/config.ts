import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { z } from 'zod';

import { providerIdSchema } from '@/api/schema';

const configSchema = z.object({
  timeoutSeconds: z.number().positive(),
  /** 토론에서 참가자들이 말하는 횟수의 상한 */
  maxTurns: z.number().int().positive(),
  /** 누군가 손을 든 뒤 나머지를 기다리는 시간 */
  handWaitSeconds: z.number().positive(),
  summarizer: z.object({ provider: providerIdSchema, model: z.string() }),
  /** 웹에서 사실을 확인하는 Claude 모델. 검색은 `claude` CLI만 한다 */
  checkerModel: z.string(),
  /** 100만 토큰당 달러. 사용량만 알려 주는 Gemini의 비용을 계산한다 */
  prices: z.record(
    z.string(),
    z.object({ input: z.number(), cachedInput: z.number(), output: z.number() }),
  ),
  models: z.record(providerIdSchema, z.array(z.string()).min(1)),
});

/** 빌드에 굳히지 않고 실행할 때 읽는다 — `config.json`을 고치고 서버만 다시 켜면 된다 */
let cached: z.infer<typeof configSchema> | undefined;
export function config() {
  cached ??= configSchema.parse(
    JSON.parse(readFileSync(join(process.cwd(), 'config.json'), 'utf8')),
  );
  return cached;
}

export const dataDir = () => process.env.AI_MEETING_DATA_DIR ?? join(process.cwd(), 'data');
export const workspaceDir = () => join(process.cwd(), '.workspace');
