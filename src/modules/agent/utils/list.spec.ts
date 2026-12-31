import type { Agent, Provider } from '@/api/schema';

import { PRESETS } from '../consts/presets';
import { addAgent, applyPreset, defaultAgents } from './list';

const providers: Provider[] = [
  { id: 'claude', name: 'Claude', models: ['opus', 'haiku'], available: true },
  { id: 'gemini', name: 'Gemini', models: ['g'], available: true },
  { id: 'muse', name: 'Muse', models: ['m'], available: false },
];
const agent = (patch: Partial<Agent> = {}): Agent => ({
  name: '',
  provider: 'claude',
  model: 'opus',
  prompt: '',
  ...patch,
});

test('기본 참가자는 쓸 수 있는 회사만 넣는다', () => {
  expect(defaultAgents(providers).map((a) => a.provider)).toEqual(['claude', 'gemini']);
});

test('추가할 때는 아직 없는 예시를 쓰고 5명에서 멈춘다', () => {
  let agents = defaultAgents(providers);
  for (let i = 0; i < 5; i += 1) agents = addAgent(agents, providers);
  expect(agents.map((a) => a.name)).toEqual(PRESETS.map((p) => p.name));
});

describe('예시 넣기', () => {
  const [first, second] = PRESETS;

  test('빈 칸이면 이름과 프롬프트를 채운다', () => {
    expect(applyPreset(agent(), first.name)).toMatchObject(first);
  });
  test('직접 쓴 프롬프트와 이름은 남긴다', () => {
    const next = applyPreset(agent({ name: '내 이름', prompt: '직접 씀' }), first.name);
    expect(next).toMatchObject({ name: '내 이름', prompt: `직접 씀\n\n${first.prompt}` });
  });
  test('다른 예시 그대로였으면 바꿔 넣는다', () => {
    expect(applyPreset(agent({ prompt: first.prompt }), second.name).prompt).toBe(second.prompt);
  });
});
