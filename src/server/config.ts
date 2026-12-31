import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { z } from 'zod';

import { providerIdSchema } from '@/api/schema';

const configSchema = z.object({
  timeoutSeconds: z.number().positive(),
  summarizer: z.object({ provider: providerIdSchema, model: z.string() }),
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
