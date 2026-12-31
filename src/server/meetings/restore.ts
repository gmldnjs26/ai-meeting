import { z } from 'zod';

import { type Meeting, meetingSchema, phaseSchema } from '@/api/schema';

/** 첫 버전의 회의는 참가자가 모델 이름과 역할뿐이었다 */
const legacySchema = z.looseObject({
  participants: z.array(z.enum(['claude', 'gemini', 'muse'])),
  roles: z.record(z.string(), z.string()),
});
const LEGACY_NAMES = { claude: 'Claude', gemini: 'Gemini', muse: 'Muse' };

function upgrade(raw: unknown): unknown {
  const legacy = legacySchema.safeParse(raw);
  if (!legacy.success || 'agents' in legacy.data) return raw;
  const { participants, roles, ...rest } = legacy.data;
  const agents = participants.map((id) => ({
    id,
    name: LEGACY_NAMES[id],
    provider: id,
    model: '',
    prompt: roles[id] ?? '',
  }));
  return { materials: [], ...rest, agents };
}

/** 디스크의 회의를 되살린다. 서버가 회의 도중 꺼졌으면 이어서 돌릴 수 있게 멈춘 단계를 남긴다 */
export function restoreMeeting(raw: unknown): Meeting {
  const meeting = meetingSchema.parse(upgrade(raw));
  const running = phaseSchema.safeParse(meeting.status);
  if (!running.success) return meeting;
  return {
    ...meeting,
    status: 'error',
    failedPhase: running.data,
    errors: ['서버가 중간에 종료됐어요.'],
  };
}
