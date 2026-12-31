import type { Provider, ProviderId } from '@/api/schema';

import { config } from '../config';
import { callClaude } from './claude';
import { callGemini } from './gemini';
import { callMuse } from './muse';
import type { CallModel } from './types';

const PROVIDERS: Record<ProviderId, { name: string; call: CallModel; available: () => boolean }> = {
  claude: { name: 'Claude', call: callClaude, available: () => true },
  gemini: { name: 'Gemini', call: callGemini, available: () => true },
  muse: {
    name: 'Muse',
    call: callMuse,
    available: () => Boolean(process.env.OPENROUTER_API_KEY),
  },
};

export const callerOf = (id: ProviderId) => PROVIDERS[id].call;
export const isAvailable = (id: ProviderId) => PROVIDERS[id].available();

export const listProviders = (): Provider[] =>
  (['claude', 'gemini', 'muse'] as const).map((id) => ({
    id,
    name: PROVIDERS[id].name,
    models: config().models[id],
    available: PROVIDERS[id].available(),
  }));
