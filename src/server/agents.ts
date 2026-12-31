import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { type Agent, agentListSchema } from '@/api/schema';

import { config, dataDir } from './config';
import { InputError } from './errors';
import { writeData } from './files';

const FILE = 'agents.json';

export function assertKnownModels(agents: readonly Agent[]) {
  if (agents.some((a) => !config().models[a.provider].includes(a.model))) {
    throw new InputError('목록에 없는 모델이에요.');
  }
}

export function saveAgents(input: unknown) {
  const agents = agentListSchema.parse(input);
  assertKnownModels(agents);
  writeData(FILE, JSON.stringify(agents, null, 2));
}

/** 저장한 적이 없거나 `config.json`에서 모델이 빠졌으면 null. 화면이 기본값을 쓴다 */
export function loadAgents(): Agent[] | null {
  let raw: string;
  try {
    raw = readFileSync(join(dataDir(), FILE), 'utf8');
  } catch {
    return null;
  }
  try {
    const agents = agentListSchema.parse(JSON.parse(raw));
    assertKnownModels(agents);
    return agents;
  } catch (error) {
    console.error('[agents] 저장된 참가자를 쓸 수 없어 기본값으로 시작한다', error);
    return null;
  }
}
