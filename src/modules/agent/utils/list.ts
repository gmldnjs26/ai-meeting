import { type Agent, LIMITS, type Provider } from '@/api/schema';

import { PRESETS } from '../consts/presets';

/** 처음 쓰는 사람의 참가자 — 쓸 수 있는 회사마다 한 명 */
export function defaultAgents(providers: readonly Provider[]): Agent[] {
  return providers
    .filter((p) => p.available)
    .map((p, index) => ({ ...PRESETS[index], provider: p.id, model: p.models[0] }));
}

/** 아직 없는 예시로 한 명 더한다. 예시를 다 썼으면 빈 참가자를 더한다 */
export function addAgent(agents: readonly Agent[], providers: readonly Provider[]): Agent[] {
  const provider = providers.find((p) => p.available);
  if (provider === undefined || agents.length >= LIMITS.maxAgents) return [...agents];
  const preset = PRESETS.find((p) => !agents.some((a) => a.name === p.name));
  const { name, prompt } = preset ?? { name: '', prompt: '' };
  return [...agents, { name, prompt, provider: provider.id, model: provider.models[0] }];
}

/** 예시를 넣는다. 직접 쓴 프롬프트는 지우지 않고 뒤에 붙인다 */
export function applyPreset(agent: Agent, presetName: string): Agent {
  const preset = PRESETS.find((p) => p.name === presetName);
  if (preset === undefined) return agent;
  const written = agent.prompt.trim() !== '' && !PRESETS.some((p) => p.prompt === agent.prompt);
  return {
    ...agent,
    name: agent.name.trim() === '' ? preset.name : agent.name,
    prompt: written ? `${agent.prompt}\n\n${preset.prompt}`.slice(0, LIMITS.prompt) : preset.prompt,
  };
}
