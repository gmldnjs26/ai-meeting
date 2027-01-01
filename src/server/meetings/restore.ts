import { z } from 'zod';

import { type Meeting, meetingSchema, phaseSchema } from '@/api/schema';

import { withoutBold } from './plain-text';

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

/** 토론 방식 이전의 진행 단계. 이 단계에서 멈춘 회의는 이을 엔진이 없다 */
const oldProgressSchema = z.looseObject({
  status: z.enum(['ideate', 'critique', 'pick', 'refine', 'summarize', 'error']),
  turns: z.undefined().optional(),
});

function closeOldProgress(raw: unknown): unknown {
  const old = oldProgressSchema.safeParse(raw);
  if (!old.success) return raw;
  return {
    ...old.data,
    status: 'error',
    failedPhase: undefined,
    errors: ['예전 방식의 회의라 이어서 할 수 없어요. 같은 주제로 새 회의를 시작하세요.'],
  };
}

/** 근거를 표시하기 전의 기획안은 이유와 위험이 문장뿐이었다 */
const oldPlanSchema = z.looseObject({
  reasons: z.array(z.string()),
  risks: z.array(z.string()),
  verdict: z.undefined().optional(),
});
const ungrounded = (text: string) => ({ text, basis: null, factId: '' });

function upgradePlan(raw: unknown): unknown {
  const old = oldPlanSchema.safeParse(withoutBold(raw));
  if (!old.success) return raw;
  return {
    details: '',
    confidence: null,
    weakness: '',
    candidates: [],
    ...old.data,
    verdict: 'adopt',
    reasons: old.data.reasons.map(ungrounded),
    risks: old.data.risks.map(ungrounded),
  };
}

const planHolderSchema = z.looseObject({
  result: z.unknown().optional(),
  messages: z.array(z.looseObject({ phase: z.string(), content: z.unknown() })).default([]),
});

/** 첫 방식의 회의는 기획안이 발언(`messages`)에도 들어 있다 */
function upgradePlans(raw: unknown): unknown {
  const holder = planHolderSchema.safeParse(raw);
  if (!holder.success) return raw;
  const { result, messages, ...rest } = holder.data;
  return {
    ...rest,
    ...(result === undefined ? {} : { result: upgradePlan(result) }),
    messages: messages.map((m) =>
      m.phase === 'summarize' ? { ...m, content: upgradePlan(m.content) } : m,
    ),
  };
}

/** 답을 쓰던 중에 꺼졌으면 다시 물을 수 있게 한다 */
const closeChat = (meeting: Meeting): Meeting =>
  meeting.chatting
    ? { ...meeting, chatting: false, chatError: '서버가 중간에 종료됐어요.' }
    : meeting;

/** 디스크의 회의를 되살린다. 서버가 회의 도중 꺼졌으면 이어서 돌릴 수 있게 멈춘 단계를 남긴다 */
export function restoreMeeting(raw: unknown): Meeting {
  const meeting = closeChat(meetingSchema.parse(upgradePlans(closeOldProgress(upgrade(raw)))));
  const running = phaseSchema.safeParse(meeting.status);
  if (!running.success) return { ...meeting, speaking: [], raising: null };
  return {
    ...meeting,
    speaking: [],
    raising: null,
    status: 'error',
    failedPhase: running.data,
    errors: ['서버가 중간에 종료됐어요.'],
  };
}
